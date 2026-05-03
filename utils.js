// Shared Utility Functions
const utils = {
    sleep: (ms) => new Promise(resolve => setTimeout(resolve, ms)),

    waitForElement: (selector, timeout = 10000) => {
        return new Promise((resolve) => {
            const el = document.querySelector(selector);
            if (el) return resolve(el);

            const observer = new MutationObserver((mutations, obs) => {
                const el = document.querySelector(selector);
                if (el) {
                    obs.disconnect();
                    resolve(el);
                }
            });

            // Optimized observer for specific targets
            observer.observe(document.body, { childList: true, subtree: true });
            setTimeout(() => {
                observer.disconnect();
                resolve(null);
            }, timeout);
        });
    },

    observeDOM: (callback, options = { childList: true, subtree: true }) => {
        const observer = new MutationObserver(callback);
        observer.observe(document.body, options);
        return observer;
    },

    isVisible: (el) => {
        if (!el) return false;
        const style = window.getComputedStyle(el);
        return style.display !== 'none' &&
               style.visibility !== 'hidden' &&
               style.opacity !== '0' &&
               el.offsetWidth > 0 &&
               el.offsetHeight > 0;
    },

    findElementByText: (text) => {
        const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
            {
                acceptNode: function(node) {
                    if (node.nodeValue.trim().includes(text)) {
                        return NodeFilter.FILTER_ACCEPT;
                    }
                    return NodeFilter.FILTER_SKIP;
                }
            },
            false
        );

        let node;
        let candidates = [];
        while ((node = walker.nextNode())) {
            let parent = node.parentElement;
            let isNodeVisible = true;
            let current = parent;
            
            while (current && current !== document.body) {
                const style = window.getComputedStyle(current);
                if (style.display === 'none' || style.visibility === 'hidden') {
                    isNodeVisible = false;
                    break;
                }
                current = current.parentElement;
            }

            if (isNodeVisible) {
                candidates.push(parent);
            }
        }

        // Prioritize interactive elements
        for (let el of candidates) {
            let current = el;
            while (current && current !== document.body) {
                const tagName = current.tagName.toLowerCase();
                const role = current.getAttribute('role');
                if (tagName === 'button' || tagName === 'a' || role === 'menuitem' || role === 'button' || role === 'option') {
                    return current;
                }
                current = current.parentElement;
            }
        }
        
        return candidates.length > 0 ? candidates[0] : null;
    },

    getStorage: (key) => {
        return new Promise((resolve) => {
            chrome.storage.local.get([key], (result) => {
                resolve(result[key]);
            });
        });
    },

    patchHistoryAPI: (eventName) => {
        const originalPushState = history.pushState;
        const originalReplaceState = history.replaceState;

        history.pushState = function () {
            originalPushState.apply(this, arguments);
            window.dispatchEvent(new Event(eventName));
        };

        history.replaceState = function () {
            originalReplaceState.apply(this, arguments);
            window.dispatchEvent(new Event(eventName));
        };

        window.addEventListener('popstate', () => {
            window.dispatchEvent(new Event(eventName));
        });
    }
};