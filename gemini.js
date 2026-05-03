(function() {
    let isProcessing = false;

    async function selectGeminiModel(targetModel) {
        if (isProcessing) return;
        isProcessing = true;
        
        try {
            console.log(`[Gemini Auto Selector] Attempting to select model: ${targetModel}`);
            await utils.sleep(1000);
            
            // 드롭다운 메뉴 열기 (제공된 HTML 구조 반영)
            const dropdown = document.querySelector('.logo-pill-label-container') || document.querySelector('button[aria-haspopup="menu"], button[aria-label*="model"]');
            
            if (dropdown && utils.isVisible(dropdown)) {
                // 현재 선택된 모델 텍스트가 이미 타겟 모델인지 확인
                const currentLabel = dropdown.textContent || dropdown.innerText;
                if (currentLabel.trim().toLowerCase() === targetModel.trim().toLowerCase()) {
                    console.log(`[Gemini Auto Selector] Target model is already selected: ${targetModel}`);
                    return; // 이미 선택되어 있으면 종료
                }

                dropdown.click();
                await utils.sleep(500);

                // 메뉴 리스트 내의 각 모델 옵션 검색
                let modelOption = null;
                const menuOptions = document.querySelectorAll('.bard-mode-list-button .mode-title');
                
                for (let option of menuOptions) {
                    if (option.textContent.trim().toLowerCase() === targetModel.trim().toLowerCase()) {
                        modelOption = option.closest('button'); // 실제 클릭 가능한 버튼 요소로 거슬러 올라감
                        break;
                    }
                }
                
                // fallback: TreeWalker를 사용한 기존 로직
                if (!modelOption) {
                    modelOption = utils.findElementByText(targetModel);
                }

                if (modelOption && utils.isVisible(modelOption)) {
                    modelOption.click();
                    console.log(`[Gemini Auto Selector] Model selected: ${targetModel}`);
                } else {
                    console.log(`[Gemini Auto Selector] Target model not found: ${targetModel}`);
                    document.body.click(); // Close dropdown
                }
            }
            
            const inputSelector = '.ql-editor, rich-textarea div[contenteditable="true"], textarea';
            const input = await utils.waitForElement(inputSelector, 5000);
            if (input && utils.isVisible(input)) {
                input.focus();
            }
        } catch (error) {
            console.error('[Gemini Auto Selector] Error:', error);
        } finally {
            isProcessing = false;
        }
    }

    async function run() {
        const targetModel = await utils.getStorage('targetModel_gemini') || await utils.getStorage('targetModel');
        if (targetModel && targetModel !== 'None') {
            selectGeminiModel(targetModel);
        }
    }

    chrome.storage.onChanged.addListener((changes, namespace) => {
        if (namespace === 'local' && (changes.targetModel || changes.targetModel_gemini)) {
            run();
        }
    });

    utils.patchHistoryAPI('gemini_spa_change');
    window.addEventListener('gemini_spa_change', () => {
        setTimeout(run, 800);
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', run);
    } else {
        run();
    }
})();
