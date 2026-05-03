document.addEventListener('DOMContentLoaded', async () => {
    const chatgptSelect = document.getElementById('chatgpt');
    const claudeSelect = document.getElementById('claude');
    const geminiSelect = document.getElementById('gemini');
    const saveBtn = document.getElementById('saveBtn');
    const statusDiv = document.getElementById('status');

    // Load current settings
    const models = await Storage.getSettings();
    
    // Set selected values if they exist, otherwise fallback to first option
    if (models.chatgpt) chatgptSelect.value = models.chatgpt;
    if (models.claude) claudeSelect.value = models.claude;
    if (models.gemini) geminiSelect.value = models.gemini;

    // Save settings
    saveBtn.addEventListener('click', async () => {
        const newModels = {
            chatgpt: chatgptSelect.value,
            claude: claudeSelect.value,
            gemini: geminiSelect.value
        };
        await Storage.saveSettings(newModels);
        statusDiv.textContent = 'Settings saved!';
        setTimeout(() => { statusDiv.textContent = ''; }, 2000);
    });
});