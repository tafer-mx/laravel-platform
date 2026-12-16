const initializedRoots = new WeakSet();

function handleBasicTextLinkClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    const link = target?.closest('[data-basic-text-link][href^="#"]');

    if (!link) {
        return;
    }

    const href = link.getAttribute('href');

    if (!href || href === '#') {
        return;
    }

    let section;

    try {
        section = document.querySelector(href);
    } catch {
        return;
    }

    if (!section) {
        return;
    }

    event.preventDefault();
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.pushState(null, '', href);
}

export function initBasicTextLinks(root = document) {
    if (!root || initializedRoots.has(root)) {
        return;
    }

    initializedRoots.add(root);
    root.addEventListener('click', handleBasicTextLinkClick);
}
