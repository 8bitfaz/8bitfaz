// src/apps/notepad/notepad-editor.js
import { languages } from '../../config/languages.js';

export class NotepadEditor {
    constructor(container, options = {}) {
        this.container = container;
        this.options = options;
        this.container.innerHTML = this._getHTML();
        this._initEditor();
    }

    _getHTML() {
        return `
            <div class="notepad-prompt">Feel free to brainstorm here, send me an idea, suggestions, or write me something. I will read it.<br></div>
            <div class="notepad-send-bar">
                <button class="notepad-send-button" type="button">Send to Faz</button>
            </div>
            <div class="editor-wrapper">
                <pre><code class="highlighted"></code></pre>
                <textarea class="codeInput" spellcheck="false"></textarea>
            </div>
            <div class="status-bar">
                <p class="status-bar-field statusText">Ready</p>
                <p class="status-bar-field lineCount">Lines: 1</p>
            </div>
        `;
    }

    _initEditor() {
        this.isDirty = false;
        this.wordWrap = false;

        this.codeInput = this.container.querySelector('.codeInput');
        this.sendBar = this.container.querySelector('.notepad-send-bar');
        this.sendButton = this.container.querySelector('.notepad-send-button');
        if (this.sendButton && this.options.onSend) {
            this.sendButton.addEventListener('click', () => this.options.onSend());
        }
        this.highlighted = this.container.querySelector('.highlighted');
        this.statusText = this.container.querySelector('.statusText');
        this.lineCount = this.container.querySelector('.lineCount');
        this.currentLanguage = this.options.language || 'text';

        this.codeInput.addEventListener('input', () => {
            this.isDirty = true;
            this.updateHighlight();
            if (this.options.onInput) {
                this.options.onInput();
            }
        });

        this.codeInput.addEventListener('scroll', this.syncScroll.bind(this));

        this.updateHighlight();
        this.syncPadding();

        if (this.options.win) {
            this.options.win.on('resize', this.syncPadding.bind(this));
        }

        // v15: the jQuery 'resize' binding above never actually fires —
        // os-gui's $Window does not trigger a 'resize' event on itself —
        // so after the window was resized, shown, or gained scrollbars,
        // the highlight overlay kept stale padding and text at line ends
        // was clipped ("cutting out"). Observe the textarea's content
        // box instead: it changes exactly when the padding inputs
        // (scrollbar presence/size) change.
        if (typeof ResizeObserver !== "undefined") {
            this._paddingObserver = new ResizeObserver(() => this.syncPadding());
            this._paddingObserver.observe(this.codeInput, { box: "content-box" });
        }
    }

    // The "Send to Faz" bar belongs to the fresh brainstorm note only.
    // When Notepad is displaying an opened file, the app hides the bar
    // entirely so the layout is stock Notepad again.
    setSendBarVisible(visible) {
        if (this.sendBar) {
            this.sendBar.style.display = visible ? '' : 'none';
        }
    }

    getValue() {
        return this.codeInput.value;
    }

    setValue(value) {
        this.codeInput.value = value;
        this.updateHighlight();
        // v15: scrollbars can appear once content lands; re-measure on
        // the next frame, when the new layout has settled.
        requestAnimationFrame(() => this.syncPadding());
    }

    setLanguage(lang) {
        this.currentLanguage = lang;
        this.updateHighlight();
    }

    setWordWrap(value) {
        this.wordWrap = value;
        this.applyWordWrap();
        this.syncPadding();
    }

    toggleWordWrap() {
        this.setWordWrap(!this.wordWrap);
    }

    applyWordWrap() {
        const styleValue = this.wordWrap ? 'pre-wrap' : 'pre';
        const overflowValue = this.wordWrap ? 'break-word' : 'normal';
        this.codeInput.style.whiteSpace = styleValue;
        this.codeInput.style.overflowWrap = overflowValue;
        this.highlighted.style.whiteSpace = styleValue;
        this.highlighted.style.overflowWrap = overflowValue;
        this.updateHighlight();
    }

    syncPadding() {
        const scrollbarWidth = this.codeInput.offsetWidth - this.codeInput.clientWidth;
        const scrollbarHeight = this.codeInput.offsetHeight - this.codeInput.clientHeight;
        const preElement = this.highlighted.parentElement;
        preElement.style.paddingRight = `${scrollbarWidth + 8}px`;
        preElement.style.paddingBottom = `${scrollbarHeight + 8}px`;
    }

    syncScroll() {
        const preElement = this.highlighted.parentElement;
        preElement.scrollTop = this.codeInput.scrollTop;
        preElement.scrollLeft = this.codeInput.scrollLeft;
        this.highlighted.scrollTop = this.codeInput.scrollTop;
        this.highlighted.scrollLeft = this.codeInput.scrollLeft;
    }

    updateHighlight() {
        const code = this.codeInput.value;
        const language = languages.find(lang => lang.id === this.currentLanguage);
        this.highlighted.textContent = code + '\n';
        this.highlighted.className = `highlighted language-${language ? language.hljs : 'text'}`;
        this.highlighted.removeAttribute('data-highlighted');
        if (typeof hljs !== 'undefined') {
            hljs.highlightElement(this.highlighted);
        }
        this.lineCount.textContent = `Lines: ${code.split('\n').length}`;
        this.syncScroll();
    }

    focus() {
        this.codeInput.focus();
    }
}
