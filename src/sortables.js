const sortables = (function(window, document) {
    'use strict';

    let idCounter = 0;

    function uniqueId(prefix) {
        const id = ++idCounter + '';
        return prefix ? prefix + id : id;
    }
    
    class Sortable {
        constructor(el, config) {
            this.el = el;
            this.id = config.id;
            this.config = config;
            this.listeners = {};
            this.draggable = null;
            this.handle = null;
            this.nestable = false;
            
            if (typeof this.config['nestable'] !== 'undefined') {
                this.nestable = this.config['nestable'];
            }
            
            this.el.setAttribute('data-sortable-id', this.id);
            
            this.items().forEach(el => {
                el.setAttribute('draggable', true);
            });
            
            // event listeners:
            this.el.addEventListener('mousedown', (e) => {
                if (typeof this.config['handle'] !== 'undefined') {
                    this.handle = event.target.closest(this.config['handle']);
                }
            });

            this.dragstartListener = (e) => this.dragstart(e);
            this.dragendListener = (e) => this.dragend(e);
            this.dragoverListener = (e) => this.dragover(e);
            this.dragleaveListener = (e) => this.dragleave(e);
            this.dropListener = (e) => this.drop(e);
            
            // add event listeners:
            this.el.addEventListener('dragstart', this.dragstartListener, false);
            this.el.addEventListener('dragend', this.dragendListener, false);
            this.el.addEventListener('dragover', this.dragoverListener, false);
            this.el.addEventListener('dragleave', this.dragleaveListener, false);
            this.el.addEventListener('drop', this.dropListener, false);
        }
        dragstart(event) {
            if (typeof this.config['handle'] !== 'undefined' && !this.handle) {
                event.preventDefault();
            }
            
            const target = event.target.closest('[draggable]');
            
            if (!target) {
                return;
            }

            this.draggable = target;
            
            if (typeof this.config['clone'] !== 'undefined' && this.config['clone'] === true) {
                this.draggable = this.draggable.cloneNode(true);
            }
            
            sortables.currentId = this.id;
            
            if (typeof this.config['ghost'] !== 'undefined' && this.config['ghost'] === false) {
                const canvas = document.createElement('canvas');
                event.dataTransfer.setDragImage(canvas, 0, 0);
                canvas.remove();
            }
            
            this.fire('dragstart', [event, this]);
        }
        dragend(event) {
            this.fire('dragend', [event, this]);
        }        
        dragover(event) {
            if (! this.canDragover(event)) {
                return;
            }
            
            event.preventDefault();
            
            const target = event.target.closest('[draggable]');

            if (!target || !this.draggable) {
                return;
            }

            const rect = target.getBoundingClientRect()
            const offsetY = rect.y + (rect.height/2);
            const offsetX = event.clientX - rect.x;
            
            if (offsetX > 50 && this.config.selector === 'li' && this.nestable) {
                this.nestDraggable(event, target);
            } else {
                if (event.clientY - offsetY > 0) {
                    target.after(this.draggable);
                } else {
                    target.before(this.draggable);
                }                
            }

            this.fire('dragover', [event, this]);
        }
        canDragover(event) {
            const id = sortables.currentId;

            if (typeof this.config['allow'] === 'undefined') {
                return this.id !== id ? false : true;
            }
            
            if (this.id !== id) {
                this.draggable = sortables.get(id).draggable;
            }
            
            return this.config['allow'].includes(id) ? true : false;
        }
        nestDraggable(event, target) {
            const prev = this.draggable.previousElementSibling;
            
            if (!prev) {
                return;
            }

            let ul = prev.querySelector('ul');
                        
            if (ul && ul.childElementCount > 0) {
                return;
            }

            if (!ul) {
                ul = document.createElement('ul');
            }

            ul.appendChild(this.draggable);
            prev.appendChild(ul);
        }
        dragleave(event) {
            this.fire('dragleave', [event, this]);
        }
        drop(event) {
            this.fire('drop', [event, this]);
        }
        items() {
            return this.el.querySelectorAll(this.config.selector);
        }
        listen(eventName, callback) {
            if (typeof this.listeners[eventName] === 'undefined') {
                this.listeners[eventName] = [];
            }
            
            this.listeners[eventName].push(callback);
        }
        fire(eventName, parameters) {
            if (typeof this.listeners[eventName] === 'object') {
                this.listeners[eventName].forEach(listener => {
                    if (typeof listener === 'function') {
                        if (parameters instanceof Array) {
                            listener(...parameters);
                        } else if (parameters instanceof Object) {
                            listener(parameters);
                        }
                    }
                });
            }
        }
    }
    
    const sortables = {
        items: {},
        currentId: null,
        register: function() {
            const sortables = document.querySelectorAll('[data-sortable]');

            sortables.forEach(el => {
                const config = JSON.parse(el.getAttribute('data-sortable'));

                if (typeof config['id'] === 'undefined') {
                    config['id'] = uniqueId();
                }
                
                el.removeAttribute('data-sortable');
                
                if (this.has(config['id'])) {
                    return;
                }
                
                this.set(config['id'], new Sortable(el, config));
            });
        },
        set: function(id, obj) {
            this.items[id] = obj;
        },
        get: function(id) {
            return this.items[id];
        },
        delete: function(id) {
            delete this.items[id];
        },
        has: function(id) {
            return (typeof this.items[id] === 'undefined') ? false : true;
        },
        create: function(el, config = {}) {
            if (!el) {
                return;
            }
            
            if (typeof config['id'] === 'undefined') {
                config['id'] = uniqueId();
            }

            if (! this.has(config['id'])) {
                this.set(config['id'], new Sortable(el, config));
            }
            
            return this.items[config['id']];
        }
    };
    
    document.addEventListener('DOMContentLoaded', (e) => {
        sortables.register();
    });
    
    return sortables;
    
})(window, document);

export default sortables;