document.addEventListener('DOMContentLoaded', () => {
    const scanBtn = document.getElementById('scan-btn');
    const resultsContainer = document.getElementById('results-container');
    const emptyState = document.getElementById('empty-state');
    const fieldCountEl = document.getElementById('field-count');
    const dropdownList = document.getElementById('dropdown-list');

    scanBtn.addEventListener('click', async () => {
        // Show loading state
        scanBtn.disabled = true;
        scanBtn.querySelector('span').textContent = 'Scanning...';

        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

            if (!tab) {
                alert("No active tab found.");
                return;
            }

            // We use bridging via chrome.tabs.sendMessage to the content script
            chrome.tabs.sendMessage(tab.id, { action: "getFormData" }, (response) => {
                if (chrome.runtime.lastError) {
                    console.error(chrome.runtime.lastError);
                    alert("Could not scan this page. Please refresh the page and try again.");
                    resetBtn();
                    return;
                }

                displayResults(response);
                resetBtn();
            });
        } catch (err) {
            console.error(err);
            alert("Error scanning page.");
            resetBtn();
        }
    });

    function resetBtn() {
        scanBtn.disabled = false;
        scanBtn.querySelector('span').textContent = 'Scan Page';
    }

    function displayResults(data) {
        if (!data) return;

        // Toggle visibility
        emptyState.classList.add('hidden');
        resultsContainer.classList.remove('hidden');

        fieldCountEl.textContent = `${data.totalFields} form fields detected`;
        dropdownList.innerHTML = '';

        if (data.selects.length === 0) {
            dropdownList.innerHTML = '<p style="text-align:center; color: var(--text-muted); font-size: 0.8rem; padding: 20px;">No dropdowns found on this page.</p>';
            return;
        }

        data.selects.forEach((select, index) => {
            const item = document.createElement('div');
            item.className = 'dropdown-item';

            const optionsHtml = select.options.map(opt => `
        <li>
          <span>${opt.text || '(empty text)'}</span>
          <span class="option-value">${opt.value || '(empty value)'}</span>
        </li>
      `).join('');

            item.innerHTML = `
        <div class="dropdown-header">
          <span class="dropdown-label">${select.label}</span>
          <div class="header-actions">
            <button class="copy-btn" data-index="${index}">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
              <span>Copy HTML</span>
            </button>
            <span class="option-count">${select.optionCount}</span>
          </div>
        </div>
        <ul class="option-list">
          ${optionsHtml}
        </ul>
      `;

            // Add copy logic
            const copyBtn = item.querySelector('.copy-btn');
            copyBtn.addEventListener('click', () => {
                const html = select.options.map(opt => `<option value="${opt.value}">${opt.text}</option>`).join('\n');
                navigator.clipboard.writeText(html).then(() => {
                    const btnText = copyBtn.querySelector('span');
                    const originalText = btnText.textContent;
                    copyBtn.classList.add('success');
                    btnText.textContent = 'Copied!';

                    setTimeout(() => {
                        copyBtn.classList.remove('success');
                        btnText.textContent = originalText;
                    }, 2000);
                }).catch(err => {
                    console.error('Failed to copy: ', err);
                });
            });

            dropdownList.appendChild(item);
        });
    }
});
