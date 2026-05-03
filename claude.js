(function() {
    let isProcessing = false;

    const TIER_1_MODELS = ['Opus 4.7', 'Sonnet 4.6', 'Haiku 4.5'];
    const ALL_MODELS = ['Opus 4.7', 'Sonnet 4.6', 'Haiku 4.5', 'Opus 4.6', 'Opus 3', 'Sonnet 4.5'];

    function getNormalizedText(el) {
        return (el?.textContent || el?.innerText || '')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    }

    function getElementCenter(el) {
        const rect = el.getBoundingClientRect();
        return {
            clientX: rect.left + rect.width / 2,
            clientY: rect.top + rect.height / 2
        };
    }

    function dispatchPointerAndMouseEvent(el, type) {
        const coords = getElementCenter(el);
        const common = { bubbles: true, cancelable: true, ...coords };

        if (window.PointerEvent && type.startsWith('pointer')) {
            el.dispatchEvent(new PointerEvent(type, { ...common, pointerType: 'mouse' }));
        } else if (!type.startsWith('pointer')) {
            el.dispatchEvent(new MouseEvent(type, common));
        }
    }

    function clickElement(el) {
        dispatchPointerAndMouseEvent(el, 'pointerdown');
        dispatchPointerAndMouseEvent(el, 'mousedown');
        dispatchPointerAndMouseEvent(el, 'pointerup');
        dispatchPointerAndMouseEvent(el, 'mouseup');
        el.click();
    }

    function hoverElement(el) {
        dispatchPointerAndMouseEvent(el, 'pointerover');
        dispatchPointerAndMouseEvent(el, 'mouseover');
        dispatchPointerAndMouseEvent(el, 'pointerenter');
        dispatchPointerAndMouseEvent(el, 'mouseenter');
        dispatchPointerAndMouseEvent(el, 'pointermove');
        dispatchPointerAndMouseEvent(el, 'mousemove');
        el.focus?.();
    }

    function pressKey(el, key) {
        el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        el.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true }));
    }

    function findClickableAncestor(el) {
        return el?.closest('button, [role="button"], [aria-haspopup="menu"], [data-testid="model-selector-dropdown"]') || el;
    }

    function findClaudeDropdown() {
        const selectors = [
            '[data-testid="model-selector-dropdown"]',
            'button[aria-haspopup="menu"]',
            '[aria-haspopup="menu"]'
        ];

        for (const selector of selectors) {
            const candidates = document.querySelectorAll(selector);
            for (const candidate of candidates) {
                const text = getNormalizedText(candidate);
                const hasModelLabel = ALL_MODELS.some(model => text.includes(model.toLowerCase()));
                if (hasModelLabel && utils.isVisible(candidate)) {
                    return candidate;
                }
            }
        }

        for (const model of ALL_MODELS) {
            const label = utils.findElementByText(model);
            if (!label || label.closest('[role="menu"]')) continue;

            const dropdown = findClickableAncestor(label);
            if (dropdown && utils.isVisible(dropdown)) {
                return dropdown;
            }
        }

        return null;
    }

    function findOpenMenu({ nestedOnly = false } = {}) {
        const menus = document.querySelectorAll('[role="menu"][data-open], [data-open] [role="menu"]');
        for (const menu of menus) {
            const isNested = menu.hasAttribute('data-nested') || !!menu.closest('[data-nested]');
            if ((!nestedOnly || isNested) && utils.isVisible(menu)) {
                return menu;
            }
        }

        return null;
    }

    function findModelOption(targetModel, { nestedOnly = false } = {}) {
        const target = targetModel.trim().toLowerCase();
        const root = nestedOnly ? findOpenMenu({ nestedOnly: true }) : document;
        if (!root) return null;

        const menuItems = root.querySelectorAll('[role="menuitemradio"]');
        for (let item of menuItems) {
            const label = item.querySelector('.font-ui') || item;
            if (getNormalizedText(label) === target && utils.isVisible(item)) {
                return item;
            }
        }

        return null;
    }

    function findMoreModelsOption() {
        const openMenus = document.querySelectorAll('[role="menu"][data-open], [data-open] [role="menu"], [role="menu"]');
        for (const menu of openMenus) {
            if (!utils.isVisible(menu) || menu.hasAttribute('data-nested')) continue;

            const menuItems = menu.querySelectorAll('[role="menuitem"][aria-haspopup="menu"], [role="menuitem"]');
            for (let item of menuItems) {
                if (getNormalizedText(item).includes('more models') && utils.isVisible(item)) {
                    return item;
                }
            }
        }

        return utils.findElementByText('More models');
    }

    async function openMoreModelsMenu(moreModelsOption) {
        hoverElement(moreModelsOption);
        await utils.sleep(250);

        if (findOpenMenu({ nestedOnly: true })) return true;

        pressKey(moreModelsOption, 'ArrowRight');
        await utils.sleep(200);

        if (findOpenMenu({ nestedOnly: true })) return true;

        clickElement(moreModelsOption);
        await utils.sleep(300);

        return !!findOpenMenu({ nestedOnly: true });
    }

    async function selectClaudeModel(targetModel) {
        if (isProcessing) return;
        isProcessing = true;
        
        try {
            console.log(`[Claude Auto Selector] Attempting to select model: ${targetModel}`);
            await utils.sleep(1000);
            
            const dropdown = findClaudeDropdown();
            
            if (dropdown && utils.isVisible(dropdown)) {
                // 현재 선택된 모델 확인
                const currentLabel = getNormalizedText(dropdown);
                if (currentLabel === targetModel.trim().toLowerCase()) {
                    console.log(`[Claude Auto Selector] Target model is already selected: ${targetModel}`);
                    return;
                }

                clickElement(dropdown);
                await utils.waitForElement('[role="menu"][data-open], [data-open] [role="menu"], [role="menuitemradio"]', 3000);
                await utils.sleep(200);

                const isTier1 = TIER_1_MODELS.some(m => targetModel.toLowerCase().includes(m.toLowerCase()));
                let modelOption = null;

                if (isTier1) {
                    modelOption = findModelOption(targetModel);

                    if (modelOption && utils.isVisible(modelOption)) {
                        if (modelOption.getAttribute('aria-checked') === 'true') {
                            console.log(`[Claude Auto Selector] Tier 1 Model is already active: ${targetModel}`);
                            document.body.click();
                        } else {
                            clickElement(modelOption);
                            console.log(`[Claude Auto Selector] Tier 1 Model selected: ${targetModel}`);
                        }
                    } else {
                        console.log(`[Claude Auto Selector] Tier 1 Target model not found: ${targetModel}`);
                        document.body.click();
                    }

                } else {
                    // 3 & 4. More models 하위 메뉴 탐색 (Opus 4.6, Opus 3, Sonnet 4.5 등)
                    let moreModelsOption = findMoreModelsOption();

                    if (moreModelsOption && utils.isVisible(moreModelsOption)) {
                        const isNestedMenuOpen = await openMoreModelsMenu(moreModelsOption);
                        if (!isNestedMenuOpen) {
                            console.log(`[Claude Auto Selector] More Models -> nested menu did not open.`);
                        }

                        modelOption = findModelOption(targetModel, { nestedOnly: true });

                        if (modelOption && utils.isVisible(modelOption)) {
                            if (modelOption.getAttribute('aria-checked') === 'true') {
                                console.log(`[Claude Auto Selector] More Models -> Model is already active: ${targetModel}`);
                                document.body.click();
                            } else {
                                clickElement(modelOption);
                                console.log(`[Claude Auto Selector] More Models -> Model selected: ${targetModel}`);
                            }
                        } else {
                            console.log(`[Claude Auto Selector] More Models -> Target model not found: ${targetModel}`);
                            document.body.click(); 
                        }
                    } else {
                        console.log(`[Claude Auto Selector] "More models" option not found.`);
                        document.body.click(); 
                    }
                }
            } else {
                console.log(`[Claude Auto Selector] Dropdown not found or not visible.`);
            }
            
            const inputSelector = 'div[contenteditable="true"]';
            const input = await utils.waitForElement(inputSelector, 5000);
            if (input && utils.isVisible(input)) {
                input.focus();
            }
        } catch (error) {
            console.error('[Claude Auto Selector] Error:', error);
        } finally {
            isProcessing = false;
        }
    }

    async function run() {
        const targetModel = await utils.getStorage('targetModel_claude') || await utils.getStorage('targetModel');
        if (targetModel && targetModel !== 'None') {
            selectClaudeModel(targetModel);
        }
    }

    chrome.storage.onChanged.addListener((changes, namespace) => {
        if (namespace === 'local' && (changes.targetModel || changes.targetModel_claude)) {
            run();
        }
    });

    utils.patchHistoryAPI('claude_spa_change');
    window.addEventListener('claude_spa_change', () => {
        setTimeout(run, 800);
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', run);
    } else {
        run();
    }
})();
