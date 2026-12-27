export function download(name: string, type: string, content: string) {
    const url = URL.createObjectURL(new Blob([content], {type}));
    Object.assign(document.createElement('a'), {href: url, download: name}).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
