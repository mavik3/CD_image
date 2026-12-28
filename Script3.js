const fileInput = document.getElementById('fileInput');// document cely obsah moho html suboru
const canvas = document.getElementById('canvas');// v html hlada ten obrazok a zapisuje ho do canvas premennej
const ctx = canvas.getContext('2d');//aky format 

const brightnessSlider = document.getElementById('brightness'); //pozicia Slider 
const brightnessVal = document.getElementById('brightnessVal');//hodnota jasu

let originalImageData = null; // tu si odložíme čistú kópiu pixelov z DICOMu

fileInput.addEventListener('change', async (event) => {//event je objekt od prehladaca a subore schovany vo vnutri,   change to ako to je ked inicijujeme nico v nasom pripade to je ked uz zmenili subor
    const file = event.target.files[0];
    //const file = fileInput.files[0]; to iste ale ked urobim z niekolkymi 
    if (!file) return;

    
    // 1. Zabalíme súbor do FormData
    const formData = new FormData();//vyrvorime balik do ktoreho potom nieco poskaladame
    formData.append('file', file); //poskladame do nho nase bites s klucom 'file' 

    // 2. Pošleme POST požiadavku na FastAPI
    const response = await fetch('http://localhost:8000/upload', {
        method: 'POST',
        body: formData
    });//posilamne nas balik do python

    const result = await response.json();
    console.log('Odpoveď z Pythonu:', result);

    if (result.is_dicom && result.image_base64) {
        const img = new Image();
        img.onload = () => {//funkcia bez paramentrov
            // Nastavíme veľkosť plátna podľa rozmerov snímky
            canvas.width = img.width;
            canvas.height = img.height;
            // Vykreslíme obrázok na plátno
            ctx.drawImage(img, 0, 0);
            originalImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            brightnessSlider.value = 0;
            brightnessVal.textContent = '0';
        };
        // Prehliadač vie zobraziť Base64 priamo ako zdroj obrázka
        img.src = `data:image/png;base64,${result.image_base64}`;
    }
    fileInput.value = '';
});
brightnessSlider.addEventListener('input', () => {
    if (!originalImageData) return;

    const shift = Number(brightnessSlider.value);
    brightnessVal.textContent = shift;
    
    const newImageData = new ImageData(new Uint8ClampedArray(originalImageData.data),//Uint8ClampedArray orezanie 0 255 
    originalImageData.width,
    originalImageData.height);

    const data = newImageData.data;
    for(let i = 0; i < data.length; i+=4){
        data[i] = data[i] + shift; //R
        data[i + 1] = data[i + 1] + shift; //G
        data[i + 2] = data[i + 2] + shift;//B
    }
    ctx.putImageData(newImageData, 0, 0);
});
