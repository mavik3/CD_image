const fileInput = document.getElementById('fileInput');// document cely obsah moho html suboru
const canvas = document.getElementById('canvas');// v html hlada ten obrazok a zapisuje ho do canvas premennej
const ctx = canvas.getContext('2d');//aky format 

const brightnessSlider = document.getElementById('brightness'); //pozicia Slider 
const brightnessVal = document.getElementById('brightnessVal');//hodnota jasu

const contrastSlider = document.getElementById('contrast');
const contrastVal = document.getElementById('contrastVal');

const invertBtn = document.getElementById('invertBtn');//nase tlacidla ako premenna 
const resetBtn = document.getElementById('resetBtn');

let currMouse = 0;
const offCanvas = document.createElement('canvas');
const offCtx = offCanvas.getContext('2d');


let isInverted = false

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
            //zadavame vysku a sirku
            offCanvas.width = img.width;
            offCanvas.height = img.height;
            // Vykreslíme obrázok na plátno
            ctx.drawImage(img, 0, 0);
            originalImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            brightnessSlider.value = 0;
            brightnessVal.textContent = '0';
            contrastSlider.value = 1.0;
            contrastVal.textContent = '1.0'
            isInverted = false;
        };
        // Prehliadač vie zobraziť Base64 priamo ako zdroj obrázka
        img.src = `data:image/png;base64,${result.image_base64}`;
    }
    fileInput.value = '';
});

function Light () {
    if (!originalImageData) return;

    const B = Number(brightnessSlider.value);
    const C = Number(contrastSlider.value);

    brightnessVal.textContent = B;
    contrastVal.textContent = C.toFixed(1);

    const newImageData = new ImageData(new Uint8ClampedArray(originalImageData.data),//Uint8ClampedArray orezanie 0 255 
    originalImageData.width,
    originalImageData.height);

    const data = newImageData.data;
    for(let i = 0; i < data.length; i+=4){
        data[i] = (data[i] - 128.0) * C + 128.0 + B; //R
        data[i + 1] = (data[i + 1] - 128.0) * C + 128.0 + B; //G
        data[i + 2] = (data[i + 2] - 128.0) * C + 128.0 + B;   //B

        if(isInverted){
            data[i] = 255 - data[i];
            data[i + 1] = 255 - data[i + 1];
            data[i + 2] = 255 - data[i + 2];
        }
    }
    ctx.putImageData(newImageData, 0, 0);

    offCtx.putImageData(newImageData, 0, 0);// nase pomocne pole

    // 2. Vykreslíme výrez (podľa currMouse) na viditeľný canvas
    const sx = currMouse; //
    const sy = currMouse;
    const sw = canvas.width - 2 * currMouse;
    const sh = canvas.height - 2 * currMouse;

    ctx.clearRect(0, 0, canvas.width, canvas.height);//cistimew pred novym obrazkom
    ctx.drawImage(offCanvas, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);//nove zobrazenie
}
brightnessSlider.addEventListener('input', Light);
contrastSlider.addEventListener('input', Light);
//funkcia pre zmenu tlacidla na opacne znamienko
invertBtn.addEventListener('click', () => {
    if (!originalImageData) return;
    isInverted = !isInverted; 
    Light();
});
//funkcia pre pociatocne podmienky 
resetBtn.addEventListener('click', () => {
    if (!originalImageData) return;
    brightnessSlider.value = 0;
    contrastSlider.value = 1.0;
    isInverted = false;
    currMouse = 0;
    Light();
});
//funkcia na otacanie kolieska 
canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    if(event.deltaY < 0)
        currMouse += 5;
    else
        currMouse -= 5;
    console.log(currMouse);
    if(!originalImageData) return;
    
    const maxCrop = Math.min(canvas.width, canvas.height) / 2 - 5;
    if (currMouse < 0) currMouse = 0;
    if (currMouse > maxCrop) currMouse = maxCrop;

    Light();
});


