// This script runs in the context of the web page
(function() {
  /**
   * Scans the DOM for all form elements and their fields
   */
  function scanFields() {
    const forms = document.forms;
    const allInputs = document.querySelectorAll('input, select, textarea');
    const selects = document.querySelectorAll('select');
    
    const results = {
      totalFields: allInputs.length,
      selects: []
    };

    selects.forEach((select, index) => {
      // Try to find a label for this select
      let label = "";
      if (select.id) {
        const labelEl = document.querySelector(`label[for="${select.id}"]`);
        if (labelEl) label = labelEl.innerText.trim();
      }
      
      if (!label) {
        // Fallback to name or placeholder or nearby text
        label = select.name || select.getAttribute('aria-label') || `Dropdown #${index + 1}`;
      }

      const options = Array.from(select.options).map(opt => ({
        text: opt.text.trim(),
        value: opt.value
      }));

      results.selects.push({
        label,
        name: select.name,
        id: select.id,
        optionCount: options.length,
        options: options
      });
    });

    return results;
  }

  // Listen for messages from the popup
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "getFormData") {
      const data = scanFields();
      sendResponse(data);
    }
    return true; // Keep message channel open for async response
  });
})();
