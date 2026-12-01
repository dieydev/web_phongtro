export function exportToCsv(filename, headers, rows) {
    const escapeCell = (value) => {
        const str = String(value ?? '');
        const escaped = str.replace(/"/g, '""');
        return `"${escaped}"`;
    };

    const csvLines = [
        headers.map((h) => escapeCell(h.label)).join(','),
        ...rows.map((row) => headers.map((h) => escapeCell(row[h.key])).join(',')),
    ];

    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

