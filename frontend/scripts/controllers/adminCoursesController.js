import { courseService } from "../../services/courseService.js";
import { helpers } from "../../utils/helpers.js";
import { notifications } from "../../utils/notifications.js";
import { initDragDropSupport } from "../../utils/dragDropHelper.js";

window.adminCoursesController = function() {
    return {
        courses: [],
        loading: true,
        formOpen: false,
        editMode: false,
        helpers: helpers,
        thumbnailFile: null,
        thumbnailFileName: '',
        positionType: 'bottom',
        aboveCourseId: '',
        formData: {
            title: '',
            slug: '',
            description: '',
            price: 0,
            thumbnail_url: '',
            display_order: 0,
            is_published: false
        },
        
        ...initDragDropSupport({ itemsKey: 'courses', updateServiceFn: courseService.updateCourse.bind(courseService), entityName: 'course' }),
        
        async init() {
            await this.fetchCourses();
        },
        
        async fetchCourses() {
            this.loading = true;
            try {
                this.courses = await courseService.getCourses({ limit: 100 });
            } catch (error) {
                notifications.error("Failed to load courses database.");
            } finally {
                this.loading = false;
            }
        },
        
        openCreateModal() {
            this.editMode = false;
            this.thumbnailFile = null;
            this.thumbnailFileName = '';
            this.positionType = 'bottom';
            this.aboveCourseId = '';
            this.formData = {
                id: 0, // Placeholder
                title: '',
                slug: '',
                description: '',
                price: 0,
                thumbnail_url: '',
                display_order: 0,
                is_published: false
            };
            this.formOpen = true;
        },
        
        openEditModal(course) {
            this.editMode = true;
            this.thumbnailFile = null;
            this.thumbnailFileName = '';
            
            const currentIdx = this.courses.findIndex(c => c.id === course.id);
            if (currentIdx !== -1 && currentIdx < this.courses.length - 1) {
                this.positionType = 'above';
                this.aboveCourseId = this.courses[currentIdx + 1].id;
            } else {
                this.positionType = 'bottom';
                this.aboveCourseId = '';
            }

            this.formData = { ...course };
            this.formOpen = true;
        },
        
        async submitForm() {
            try {
                window.Alpine.store('app').setLoading(true);
                
                if (this.thumbnailFile) {
                    try {
                        let uploadSlug = this.formData.slug;
                        if (!uploadSlug && this.formData.title) {
                            const normalized = this.formData.title.toLowerCase().replace(/[\s\_]+/g, '-').replace(/[^a-z0-9\-]+/g, '').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
                            const priceStr = `${this.formData.price}`.replace('.', '-');
                            uploadSlug = `${normalized}-${priceStr}`;
                        }
                        const url = await helpers.uploadFile(this.thumbnailFile, uploadSlug, 'courses');
                        this.formData.thumbnail_url = url;
                    } catch (err) {
                        notifications.error("Thumbnail upload failed.");
                        return;
                    }
                }

                let finalDisplayOrder = 1;
                if (this.positionType === 'bottom') {
                    const maxOrder = this.courses.reduce((max, c) => c.display_order > max ? c.display_order : max, 0);
                    finalDisplayOrder = maxOrder + 1;
                } else if (this.positionType === 'above' && this.aboveCourseId) {
                    const targetCourse = this.courses.find(c => c.id == this.aboveCourseId);
                    if (targetCourse) {
                        finalDisplayOrder = targetCourse.display_order;
                    }
                }

                const coursePayload = {
                    id: this.formData.id || 0,
                    title: this.formData.title,
                    description: this.formData.description,
                    price: parseFloat(this.formData.price),
                    thumbnail_url: this.formData.thumbnail_url,
                    display_order: finalDisplayOrder,
                    is_published: this.formData.is_published
                };

                let savedCourse = null;
                if (this.editMode) {
                    savedCourse = await courseService.updateCourse(this.formData.slug, coursePayload);
                    notifications.success("Course configuration updated.");
                } else {
                    savedCourse = await courseService.createCourse(coursePayload);
                    notifications.success("New course successfully registered.");
                }
                
                // Insert/reorder local list and synchronize display orders
                let list = [...this.courses];
                if (this.editMode) {
                    list = list.filter(c => c.id !== savedCourse.id);
                }
                
                if (this.positionType === 'above' && this.aboveCourseId) {
                    const insertIndex = list.findIndex(c => c.id == this.aboveCourseId);
                    if (insertIndex !== -1) {
                        list.splice(insertIndex, 0, savedCourse);
                    } else {
                        list.push(savedCourse);
                    }
                } else {
                    list.push(savedCourse);
                }
                
                list.forEach((item, idx) => {
                    const offset = this.currentPage ? (this.currentPage - 1) * (this.limit || 10) : 0;
                    item.display_order = offset + idx + 1;
                });
                
                const promises = list.map(item => 
                    courseService.updateCourse(item.slug, { display_order: item.display_order })
                );
                await Promise.all(promises);

                this.formOpen = false;
                await this.fetchCourses();
            } catch (error) {
                notifications.error(error.message || "Failed to save course.");
            } finally {
                window.Alpine.store('app').setLoading(false);
            }
        },
        
        confirmDelete(slug) {
            window.dispatchEvent(new CustomEvent('open-modal', {
                detail: {
                    title: 'Delete Course',
                    message: `Are you sure you want to permanently delete course slug: "${slug}"? Registered enrollments will fail to fetch.`,
                    onConfirm: async () => {
                        try {
                            window.Alpine.store('app').setLoading(true);
                            await courseService.deleteCourse(slug);
                            notifications.success("Course deleted successfully.");
                            await this.fetchCourses();
                        } catch (error) {
                            notifications.error(error.message || "Failed to delete course.");
                        } finally {
                            window.Alpine.store('app').setLoading(false);
                        }
                    }
                }
            }));
        }
    };
};
