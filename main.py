import io 
import pydicom
from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
import base64
import numpy as np
from PIL import Image 

app = FastAPI()

app.add_middleware(CORSMiddleware,      #pripoji do severu filter
                   allow_origins=["*"],     # povolí požiadavky zo všetkých adries (len pre lokálny vývoj)
                   allow_methods=["*"],     # povolí všetky HTTP metódy (GET, POST, ...)
                   allow_headers=["*"],     # povolí všetky HTTP hlavičky
                   )

@app.get("/patient{patient_id}")# ceste premenna patient_id
def get_patient(patient_id: int):
    return {"id": patient_id, "status": "found"}# ziska len cislo od uzivbatela



@app.get("/scans")#query parameter 
def get_scans(modality: str = "CT", limit: int = 10):
    #http://localhost:8000/scans → použije predvolené hodnoty (modality="CT", limit=10)
    #http://localhost:8000/scans?modality=MRI&limit=5 → prepíše hodnoty na "MRI" a 5
    return {"modality": modality, "limit": limit}

@app.post("/upload")#odoslanie dat v tele poziadavky file ne URL
async def uploadFile(file: UploadFile = File(...)): #funguje tak ako paralelna funkcia tj ak subor je velky tak v toomto case server bude mat nmoznost obsuhovat aj ine poziadavky
    #file nazov kluca ktory da javascript
    #File(...) ma ho hladat v multipart/form-data
    content = await file.read() # tu pockaj p[okial ne nacita subor 
    try: 
        ds = pydicom.dcmread(io.BytesIO(content))#zabali do suboporu a vyzera ako otvoreny subor pre pydicom.read
        #2D matica pixelov
        pixels = ds.pixel_array.astype(np.float32)
        #normalixacia 
        min_val = np.min(pixels)
        max_val = np.max(pixels)
        if max_val > min_val:
            normalized = ((pixels - min_val) / (max_val - min_val)) * 255.0
        else:
            normalized = pixels 
        
        img_array = normalized.astype(np.uint8)
        #numpy do Image obrazku
        img = Image.fromarray(img_array, mode = 'L')# 'L' odtiene sivej
        #img.save("test_vystup.png")
        buffer = io.BytesIO()
        img.save(buffer, format="PNG")
        img_base64 = base64.b64encode(buffer.getvalue()).decode("utf-8")

        return {"fileName" : file.filename,
                "size-bytes" : len(content),
                "is_dicom" : True,
                "patient_name": str(ds.get("PatientName", "Neznámy")),
                "modality": str(ds.get("Modality", "Neznáma")),
                "rows": int(ds.get("Rows", 0)),
                "cols": int(ds.get("Columns", 0)),
                "image_base64": img_base64
            }
    except Exception:
        return {
            "filename": file.filename,
            "size_bytes": len(content),
            "is_dicom": False,
            "message": "Súbor nie je DICOM (alebo nemá DICOM hlavičku)."
            }

