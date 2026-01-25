const db = {
    name: 'VellumDB',
    version: 1,
    storeName: 'articles',
    async connect() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.name, this.version);
            request.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(this.storeName)) {
                    db.createObjectStore(this.storeName, { keyPath: 'id' });
                }
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    },
    async save(article) {
        const dbInstance = await this.connect();
        return new Promise((resolve, reject) => {
            const tx = dbInstance.transaction(this.storeName, 'readwrite');
            tx.objectStore(this.storeName).put(article);
            tx.oncomplete = () => resolve(article);
            tx.onerror = () => reject(tx.error);
        });
    },
    async getAll() {
        const dbInstance = await this.connect();
        return new Promise((resolve, reject) => {
            const tx = dbInstance.transaction(this.storeName, 'readonly');
            const request = tx.objectStore(this.storeName).getAll();
            request.onsuccess = () => resolve(request.result.sort((a,b) => b.id - a.id));
            request.onerror = () => reject(request.error);
        });
    },
    async delete(id) {
        const dbInstance = await this.connect();
        return new Promise((resolve, reject) => {
            const tx = dbInstance.transaction(this.storeName, 'readwrite');
            tx.objectStore(this.storeName).delete(id);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    }
};

document.addEventListener('alpine:init', () => {
    Alpine.data('readerApp', () => ({
        urlInput: '',
        isLoading: false,
        currentArticle: null,
        articles: [],
        isLibraryOpen: false,
        isNotesOpen: false,
        isDarkMode: false,
        errorMsg: '',
        isOnline: navigator.onLine,
        saveStatus: 'Saved',
        noteBuffer: '',

        async initApp() {
            this.isDarkMode = localStorage.getItem('theme') === 'dark' ||
                             (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
            this.refreshLibrary();
            this.$watch('isDarkMode', value => {
                 localStorage.setItem('theme', value ? 'dark' : 'light');
                 if (value) document.documentElement.classList.add('dark');
                 else document.documentElement.classList.remove('dark');
            });
            if (this.isDarkMode) document.documentElement.classList.add('dark');
            window.addEventListener('online', () => { this.isOnline = true; });
            window.addEventListener('offline', () => { this.isOnline = false; });
        },

        async refreshLibrary() {
            try {
                this.articles = await db.getAll();
            } catch (e) {
                console.error("DB Error", e);
            }
        },

        toggleTheme() {
            this.isDarkMode = !this.isDarkMode;
        },

        async fetchArticle() {
            if (!this.urlInput) return;
            if (!navigator.onLine) {
                this.errorMsg = "You are currently offline.";
                return;
            }
            this.isLoading = true;
            this.errorMsg = '';
            try {
                const res = await fetch(`https://iowaztlan.com/vellum/api.php?url=${encodeURIComponent(this.urlInput)}`);
                const json = await res.json();
                if (json.error) throw new Error(json.message);
                const article = {
                    id: Date.now(),
                    url: json.data.url,
                    domain: new URL(json.data.url).hostname.replace('www.', ''),
                    title: json.data.title || 'Untitled Page',
                    text_content: json.data.text_content,
                    word_count: json.data.word_count,
                    user_notes: ''
                };
                await db.save(article);
                this.urlInput = '';
                this.loadArticle(article);
                await this.refreshLibrary();
            } catch (err) {
                this.errorMsg = err.message || "Failed to fetch article.";
            } finally {
                this.isLoading = false;
            }
        },

        loadArticle(article) {
            if (!article.user_notes) article.user_notes = '';
            this.currentArticle = article;
            this.noteBuffer = article.user_notes;
            this.isLibraryOpen = false;
            this.isNotesOpen = false;
        },

        async closeArticle() {
            if (this.currentArticle) {
                // Optimistic save on close, but don't await blocking UI
                this.saveNotes();
            }
            // Immediate UI cleanup
            this.currentArticle = null;
            this.noteBuffer = '';
            this.isNotesOpen = false;
        },

        async saveNotes() {
            // Safety check: if currentArticle is already null (race condition), abort
            if (!this.currentArticle) return;

            this.currentArticle.user_notes = this.noteBuffer;
            this.saveStatus = 'Saving...';
            try {
                // Deep clone to ensure we have a clean object for IndexedDB
                const dataToSave = JSON.parse(JSON.stringify(this.currentArticle));
                await db.save(dataToSave);
                await this.refreshLibrary();
                this.saveStatus = 'Saved';
            } catch (e) {
                this.saveStatus = 'Error saving';
                console.error(e);
            }
        },

        async deleteArticle(id) {
            if(!confirm('Delete this article?')) return;
            await db.delete(id);
            await this.refreshLibrary();
            if (this.currentArticle && this.currentArticle.id === id) {
                this.closeArticle();
            }
        },

        formatDate(timestamp) {
            if(!timestamp) return '';
            return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        },

        calculateReadTime(text) {
            if(!text) return 0;
            const words = text.split(' ').length;
            return Math.ceil(words / 225);
        }
    }));
});
