// JavaScript source code
const fileInput = document.getElementById('fileInput');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

fileInput.addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // 1. Zabalíme súbor do FormData
    const formData = new FormData();
    formData.append('file', file);

    // 2. Pošleme POST požiadavku na FastAPI
    const response = await fetch('http://localhost:8000/upload', {
        method: 'POST',
        body: formData
    });

    const result = await response.json();
    console.log('Odpoveď z Pythonu:', result);

    if (result.is_dicom && result.image_base64) {
        const img = new Image();
        img.onload = () => {
            // Nastavíme veľkosť plátna podľa rozmerov snímky
            canvas.width = img.width;
            canvas.height = img.height;
            // Vykreslíme obrázok na plátno
            ctx.drawImage(img, 0, 0);
        };
        // Prehliadač vie zobraziť Base64 priamo ako zdroj obrázka
        img.src = `data:image/png;base64,${result.image_base64}`;
    }
});
fileInput.value = '';