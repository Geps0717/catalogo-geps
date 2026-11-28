from pathlib import Path
from PIL import Image, ImageOps

# Rutas: toma la carpeta 'img' y guarda las versiones ligeras en 'img_optimizada'
carpeta_origen = Path("img")
carpeta_salida = Path("img_optimizada")

ancho_maximo = 1200  # Suficiente para catálogo en celular y PC sin perder nitidez
calidad_jpg = 80     # Rango ideal (75-85): pesa mucho menos y se ve casi igual

def optimizar_imagen(ruta_entrada: Path, ruta_salida: Path):
    ruta_salida.parent.mkdir(parents=True, exist_ok=True)
    ext = ruta_entrada.suffix.lower()

    with Image.open(ruta_entrada) as img:
        # Respeta la orientación original de fotos tomadas con celular
        img = ImageOps.exif_transpose(img)

        # Reduce dimensiones solo si la imagen es más ancha que ancho_maximo
        if img.width > ancho_maximo:
            proporcion = ancho_maximo / float(img.width)
            nuevo_alto = int(img.height * proporcion)
            img = img.resize((ancho_maximo, nuevo_alto), Image.Resampling.LANCZOS)

        if ext in [".jpg", ".jpeg"]:
            if img.mode not in ("RGB", "L"):
                img = img.convert("RGB")
            img.save(
                ruta_salida,
                format="JPEG",
                quality=calidad_jpg,
                optimize=True,
                progressive=True,
            )
        elif ext == ".png":
            # Optimiza PNG sin perder transparencia ni nitidez
            img.save(ruta_salida, format="PNG", optimize=True)
        elif ext == ".webp":
            img.save(ruta_salida, format="WEBP", quality=calidad_jpg, method=6)
        else:
            # Si hay otro formato (como .gif o .svg), lo copia tal cual
            ruta_salida.write_bytes(ruta_entrada.read_bytes())

def main():
    if not carpeta_origen.exists():
        print(f"No se encontró la carpeta: {carpeta_origen.resolve()}")
        return

    archivos = [p for p in carpeta_origen.rglob("*") if p.is_file()]
    if not archivos:
        print("La carpeta img está vacía.")
        return

    for archivo in archivos:
        relativa = archivo.relative_to(carpeta_origen)
        destino = carpeta_salida / relativa
        try:
            optimizar_imagen(archivo, destino)
            antes_kb = archivo.stat().st_size / 1024
            despues_kb = destino.stat().st_size / 1024
            print(f"{relativa}: {antes_kb:.1f} KB -> {despues_kb:.1f} KB")
        except Exception as e:
            print(f"Error con {relativa}: {e}")

    print("\nListo. Revisa 'img_optimizada' antes de reemplazar 'img'.")

if __name__ == "__main__":
    main()