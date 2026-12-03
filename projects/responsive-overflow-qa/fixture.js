document.documentElement.dataset.mode = new URLSearchParams(location.search).get('mode') === 'after' ? 'after' : 'before';
