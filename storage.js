const Storage = {
    async getSettings() {
        return new Promise((resolve) => {
            chrome.storage.local.get(['targetModel_chatgpt', 'targetModel_claude', 'targetModel_gemini'], (result) => {
                resolve({
                    chatgpt: result.targetModel_chatgpt || 'None',
                    claude: result.targetModel_claude || 'None',
                    gemini: result.targetModel_gemini || 'None'
                });
            });
        });
    },
    async saveSettings(models) {
        return new Promise((resolve) => {
            chrome.storage.local.set({
                targetModel_chatgpt: models.chatgpt,
                targetModel_claude: models.claude,
                targetModel_gemini: models.gemini
            }, () => {
                resolve();
            });
        });
    }
};
