(function() {
    let isProcessing = false;

    function getNormalizedText(el) {
        return (el?.textContent || el?.innerText || '')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    }

    function findModelDropdown() {
        const selectors = [
            'button.__composer-pill[aria-haspopup="menu"]',
            'button[data-tone][aria-haspopup="menu"]',
            '[data-testid="model-switcher-dropdown"]',
            '[data-testid="model-switcher-menu"]'
        ];

        for (const selector of selectors) {
            const candidates = document.querySelectorAll(selector);
            for (const candidate of candidates) {
                if (utils.isVisible(candidate)) {
                    return candidate;
                }
            }
        }

        const buttons = document.querySelectorAll('button[aria-haspopup="menu"]');
        for (const button of buttons) {
            const label = getNormalizedText(button);
            if (['instant', 'thinking', 'pro'].some(model => label.includes(model)) && utils.isVisible(button)) {
                return button;
            }
        }

        return null;
    }

    function clickElement(el) {
        el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'mouse' }));
        el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
        el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerType: 'mouse' }));
        el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
        el.click();
    }

    function findChatGPTModelOption(targetModel) {
        const target = targetModel.trim().toLowerCase();
        const menuItems = document.querySelectorAll(
            '[data-radix-menu-content][data-state="open"] [role="menuitemradio"], [role="menu"][data-state="open"] [role="menuitemradio"], [role="menuitemradio"]'
        );

        for (let item of menuItems) {
            const itemText = getNormalizedText(item);
            const testId = (item.getAttribute('data-testid') || '').toLowerCase();

            if (itemText === target || itemText.startsWith(target) || testId.includes(target.replace(/\s+/g, '-'))) {
                return item;
            }
        }

        return utils.findElementByText(targetModel);
    }

    async function selectChatGPTModel(targetModel) {
        if (isProcessing) return;
        isProcessing = true;
        
        try {
            console.log(`[ChatGPT Auto Selector] Attempting to select model: ${targetModel}`);
            await utils.sleep(1000);
            
            const dropdown = findModelDropdown();
            
            if (dropdown && utils.isVisible(dropdown)) {
                // 현재 선택된 모델 텍스트 확인 (불필요한 클릭 방지)
                const currentLabel = getNormalizedText(dropdown);
                if (currentLabel === targetModel.trim().toLowerCase()) {
                    console.log(`[ChatGPT Auto Selector] Target model is already selected: ${targetModel}`);
                    return;
                }

                clickElement(dropdown);
                await utils.waitForElement('[data-radix-menu-content][data-state="open"], [role="menu"][data-state="open"], [role="menuitemradio"]', 3000);
                await utils.sleep(200);

                const modelOption = findChatGPTModelOption(targetModel);

                if (modelOption && utils.isVisible(modelOption)) {
                    // 선택된 아이템 클릭 확인 (이미 활성화된 상태인지 체크)
                    if (modelOption.getAttribute('aria-checked') === 'true') {
                         console.log(`[ChatGPT Auto Selector] Model is already active: ${targetModel}`);
                         document.body.click(); // Close dropdown
                    } else {
                        clickElement(modelOption);
                        console.log(`[ChatGPT Auto Selector] Model selected: ${targetModel}`);
                    }
                } else {
                    console.log(`[ChatGPT Auto Selector] Target model not found: ${targetModel}`);
                    document.body.click(); // Close dropdown
                }
            } else {
                console.log('[ChatGPT Auto Selector] Dropdown not found or not visible.');
            }
            
            const inputSelector = '#prompt-textarea';
            const input = await utils.waitForElement(inputSelector, 5000);
            if (input && utils.isVisible(input)) {
                input.focus();
            }
        } catch (error) {
            console.error('[ChatGPT Auto Selector] Error:', error);
        } finally {
            isProcessing = false;
        }
    }

    async function run() {
        const targetModel = await utils.getStorage('targetModel_chatgpt') || await utils.getStorage('targetModel');
        if (targetModel && targetModel !== 'None') {
            selectChatGPTModel(targetModel);
        }
    }

    chrome.storage.onChanged.addListener((changes, namespace) => {
        if (namespace === 'local' && (changes.targetModel || changes.targetModel_chatgpt)) {
            run();
        }
    });

    utils.patchHistoryAPI('chatgpt_spa_change');
    window.addEventListener('chatgpt_spa_change', () => {
        setTimeout(run, 800);
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', run);
    } else {
        run();
    }
})();
