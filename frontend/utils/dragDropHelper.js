import { notifications } from "../utils/notifications.js";

export function initDragDropSupport(config) {
    const { itemsKey, updateServiceFn, entityName } = config;
    
    return {
        draggedIndex: null,
        dragOverIndex: null,
        saveTimeout: null,

        // Mobile touch drag state variables
        touchTimer: null,
        touchDraggedIndex: null,
        touchDragOverIndex: null,
        isTouchDragging: false,
        _touchMoveHandler: null,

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

        // Mobile Touch Events Implementation
        touchStart(e, index) {
            // Only handle single touch dragging
            if (e.touches.length > 1) return;
            
            this.stopAutoscroll();
            this.touchDraggedIndex = index;
            this.isTouchDragging = false;
            this.touchDragOverIndex = null;
            this.floatingEl = null;
            
            if (this.touchTimer) clearTimeout(this.touchTimer);
            
            const startX = e.touches[0].clientX;
            const startY = e.touches[0].clientY;
            
            // Measure original element size and positions
            const rect = e.currentTarget.getBoundingClientRect();
            const offsetX = startX - rect.left;
            const offsetY = startY - rect.top;

            // Prevent context menu/right-click popup during touch hold (especially in DevTools Chrome emulator)
            this._contextMenuHandler = (evt) => {
                evt.preventDefault();
            };
            e.currentTarget.addEventListener('contextmenu', this._contextMenuHandler);
            
            // Set 1s press hold threshold
            this.touchTimer = setTimeout(() => {
                this.isTouchDragging = true;
                this.draggedIndex = index;

                // Save original styles and set body overflow/touchAction to hidden/none to disable native scrolling
                this.originalBodyOverflow = document.body.style.overflow;
                this.originalBodyTouchAction = document.body.style.touchAction;
                document.body.style.overflow = 'hidden';
                document.body.style.touchAction = 'none';
                
                // Visual feedback to user
                e.currentTarget.classList.add('opacity-40');
                
                // Create premium floating row clone preview
                const wrapper = document.createElement('div');
                wrapper.style.position = 'fixed';
                wrapper.style.pointerEvents = 'none';
                wrapper.style.zIndex = '9999';
                wrapper.style.width = `${rect.width}px`;
                wrapper.style.height = `${rect.height}px`;
                wrapper.style.opacity = '0.9';
                wrapper.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.25), 0 10px 10px -5px rgba(0, 0, 0, 0.15)';
                wrapper.style.transform = 'scale(0.98) rotate(1.5deg)';
                wrapper.style.transition = 'transform 0.15s ease';
                
                if (document.documentElement.classList.contains('dark')) {
                    wrapper.style.backgroundColor = '#151c2c';
                    wrapper.style.border = '1px solid rgba(255,255,255,0.08)';
                } else {
                    wrapper.style.backgroundColor = '#ffffff';
                    wrapper.style.border = '1px solid rgba(0,0,0,0.08)';
                }
                wrapper.style.borderRadius = '12px';
                wrapper.style.overflow = 'hidden';
                
                const table = document.createElement('table');
                table.style.width = '100%';
                table.style.height = '100%';
                
                const originalTable = e.currentTarget.closest('table');
                if (originalTable) {
                    table.className = originalTable.className;
                }
                
                const dummyTbody = document.createElement('tbody');
                const clonedTr = e.currentTarget.cloneNode(true);
                clonedTr.classList.remove('opacity-40');
                
                dummyTbody.appendChild(clonedTr);
                table.appendChild(dummyTbody);
                wrapper.appendChild(table);
                
                // Position clone at current element screen rect
                wrapper.style.left = `${rect.left}px`;
                wrapper.style.top = `${rect.top}px`;
                
                document.body.appendChild(wrapper);
                this.floatingEl = wrapper;
                this.touchOffsetX = offsetX;
                this.touchOffsetY = offsetY;
                
                // Premium haptic feedback
                if (navigator.vibrate) {
                    navigator.vibrate(50);
                }
                
                // Add non-passive event listener on window to prevent screen scrolling
                this._touchMoveHandler = (evt) => {
                    if (this.isTouchDragging && evt.cancelable) {
                        evt.preventDefault();
                    }
                };
                window.addEventListener('touchmove', this._touchMoveHandler, { passive: false });
            }, 1000);
            
            // Store starting touch positions
            e.currentTarget.dataset.startX = startX;
            e.currentTarget.dataset.startY = startY;
        },

        stopAutoscroll() {
            if (this.scrollInterval) {
                clearInterval(this.scrollInterval);
                this.scrollInterval = null;
            }
        },

        updateTouchDragOverAtPoint(clientX, clientY) {
            const element = document.elementFromPoint(clientX, clientY);
            const targetTr = element ? element.closest('tr[draggable="true"]') : null;
            
            if (targetTr) {
                const tbody = targetTr.parentNode;
                const draggableRows = Array.from(tbody.querySelectorAll('tr[draggable="true"]'));
                const index = draggableRows.indexOf(targetTr);
                
                if (index !== -1 && index !== this.touchDragOverIndex) {
                    // Remove hover highlights from all other rows
                    draggableRows.forEach(row => row.classList.remove('border-t-2', 'border-indigo-500'));
                    
                    // Highlight the target insertion row
                    this.touchDragOverIndex = index;
                    this.dragOverIndex = index;
                    targetTr.classList.add('border-t-2', 'border-indigo-500');
                }
            }
        },

        touchMove(e) {
            const tr = e.currentTarget;
            
            if (!this.isTouchDragging) {
                // If they haven't held for 1s but moved finger, cancel drag timer
                const startX = parseFloat(tr.dataset.startX || 0);
                const startY = parseFloat(tr.dataset.startY || 0);
                const currentX = e.touches[0].clientX;
                const currentY = e.touches[0].clientY;
                
                if (Math.abs(currentX - startX) > 10 || Math.abs(currentY - startY) > 10) {
                    if (this.touchTimer) {
                        clearTimeout(this.touchTimer);
                        this.touchTimer = null;
                    }
                }
                return;
            }
            
            // Perform dragging logic
            const touch = e.touches[0];
            this.lastTouchX = touch.clientX;
            this.lastTouchY = touch.clientY;
            
            // Update floating clone position to track finger
            if (this.floatingEl) {
                this.floatingEl.style.left = `${touch.clientX - this.touchOffsetX}px`;
                this.floatingEl.style.top = `${touch.clientY - this.touchOffsetY}px`;
            }
            
            // Autoscroll check at viewport boundaries
            const threshold = 100;
            const scrollSpeed = 10;
            
            const checkScroll = () => {
                const touchY = this.lastTouchY;
                let scrollAmt = 0;
                if (touchY < threshold) {
                    scrollAmt = -scrollSpeed;
                } else if (touchY > window.innerHeight - threshold) {
                    scrollAmt = scrollSpeed;
                }
                
                if (scrollAmt !== 0) {
                    window.scrollBy(0, scrollAmt);
                    this.updateTouchDragOverAtPoint(this.lastTouchX, this.lastTouchY);
                }
            };
            
            if (touch.clientY < threshold || touch.clientY > window.innerHeight - threshold) {
                if (!this.scrollInterval) {
                    this.scrollInterval = setInterval(checkScroll, 30);
                }
            } else {
                this.stopAutoscroll();
            }
            
            this.updateTouchDragOverAtPoint(touch.clientX, touch.clientY);
        },

        async touchEnd(e) {
            this.stopAutoscroll();
            if (this.touchTimer) {
                clearTimeout(this.touchTimer);
                this.touchTimer = null;
            }
            
            // Clean up global non-passive scroll block
            if (this._touchMoveHandler) {
                window.removeEventListener('touchmove', this._touchMoveHandler);
                this._touchMoveHandler = null;
            }
            
            // Restore body styles if they were modified
            if (this.isTouchDragging) {
                document.body.style.overflow = this.originalBodyOverflow || '';
                document.body.style.touchAction = this.originalBodyTouchAction || '';
            }
            
            // Clean up floating preview clone
            if (this.floatingEl) {
                this.floatingEl.remove();
                this.floatingEl = null;
            }
            
            const tr = e.currentTarget;
            
            // Clean up contextmenu block
            if (this._contextMenuHandler) {
                tr.removeEventListener('contextmenu', this._contextMenuHandler);
                this._contextMenuHandler = null;
            }
            
            tr.classList.remove('opacity-40');
            
            // Clear highlights from all rows
            const tbody = tr.parentNode;
            if (tbody) {
                const draggableRows = Array.from(tbody.querySelectorAll('tr[draggable="true"]'));
                draggableRows.forEach(row => row.classList.remove('border-t-2', 'border-indigo-500'));
            }
            
            if (this.isTouchDragging) {
                this.isTouchDragging = false;
                
                if (this.touchDragOverIndex !== null && this.touchDraggedIndex !== this.touchDragOverIndex) {
                    const list = this[itemsKey];
                    const movedItem = list.splice(this.touchDraggedIndex, 1)[0];
                    list.splice(this.touchDragOverIndex, 0, movedItem);
                    
                    list.forEach((item, idx) => {
                        const offset = this.currentPage ? (this.currentPage - 1) * (this.limit || 10) : 0;
                        item.display_order = offset + idx + 1;
                    });
                    
                    this.scheduleSaveOrder();
                }
            }
            
            this.touchDraggedIndex = null;
            this.touchDragOverIndex = null;
            this.draggedIndex = null;
            this.dragOverIndex = null;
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
