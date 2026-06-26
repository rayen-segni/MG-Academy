import { notifications } from "../utils/notifications.js";

export function initDragDropSupport(config) {
    const { itemsKey, updateServiceFn, entityName } = config;
    
    return {
        draggedIndex: null,
        dragOverIndex: null,
        saveTimeout: null,

        dragStart(e, index) {
            this.draggedIndex = index;
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', index);
            e.currentTarget.classList.add('opacity-40');
        },
        
        dragOver(e, index) {
            this.dragOverIndex = index;
            const tr = e.currentTarget;
            if (tr) {
                tr.classList.add('border-t-2', 'border-indigo-500');
            }
        },
        
        dragLeave(e) {
            const tr = e.currentTarget;
            if (tr) {
                tr.classList.remove('border-t-2', 'border-indigo-500');
            }
        },
        
        dragEnd(e) {
            e.currentTarget.classList.remove('opacity-40');
            const rows = document.querySelectorAll('tbody tr');
            rows.forEach(row => row.classList.remove('border-t-2', 'border-indigo-500'));
        },
        
        async drop(e, index) {
            const tr = e.currentTarget;
            if (tr) {
                tr.classList.remove('border-t-2', 'border-indigo-500');
            }
            if (this.draggedIndex === null || this.draggedIndex === index) return;
            
            const list = this[itemsKey];
            const movedItem = list.splice(this.draggedIndex, 1)[0];
            list.splice(index, 0, movedItem);
            
            list.forEach((item, idx) => {
                const offset = this.currentPage ? (this.currentPage - 1) * (this.limit || 10) : 0;
                item.display_order = offset + idx + 1;
            });
            
            this.draggedIndex = null;
            this.dragOverIndex = null;
            
            this.scheduleSaveOrder();
        },
        
        scheduleSaveOrder() {
            if (this.saveTimeout) {
                clearTimeout(this.saveTimeout);
            }
            this.saveTimeout = setTimeout(async () => {
                await this.saveOrderToDb();
            }, 3000);
        },
        
        async saveOrderToDb() {
            try {
                notifications.info(`Updating ${entityName} display order...`);
                const list = this[itemsKey];
                const promises = list.map(item => 
                    updateServiceFn(item.slug, { display_order: item.display_order })
                );
                await Promise.all(promises);
                notifications.success(`${entityName.charAt(0).toUpperCase() + entityName.slice(1)} display order updated successfully.`);
            } catch (error) {
                notifications.error(`Failed to save updated ${entityName} order.`);
                console.error(error);
            }
        }
    };
}
