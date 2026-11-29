'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ImagePlus, X } from 'lucide-react';

export type ImagensLojaSelecionadas = {
  profileImage: File | null;
  logoImage: File | null;
  bannerImage: File | null;
};

type ImageKey = keyof ImagensLojaSelecionadas;

type Props = {
  values: ImagensLojaSelecionadas;
  existingUrls?: Partial<Record<ImageKey, string | null>>;
  onChange: (key: ImageKey, file: File | null) => void;
  disabled?: boolean;
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const RASTER_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const fields: Array<{ key: ImageKey; label: string; src: string; accept: string; isLogo?: boolean }> = [
  { key: 'profileImage', label: 'Anexe a foto de perfil de sua loja', src: '/lojas/modal-editar/icone-upload.svg', accept: RASTER_TYPES.join(',') },
  { key: 'logoImage', label: 'Anexe a logo de sua loja', src: '/lojas/modal-editar/icone-upload.svg', accept: [...RASTER_TYPES, 'image/svg+xml'].join(','), isLogo: true },
  { key: 'bannerImage', label: 'Anexe o banner de sua loja', src: '/lojas/modal-editar/icone-banner.svg', accept: RASTER_TYPES.join(',') },
];

export default function CamposImagemLoja({ values, existingUrls, onChange, disabled = false }: Props) {
  const inputRefs = useRef<Partial<Record<ImageKey, HTMLInputElement | null>>>({});
  const [previews, setPreviews] = useState<Partial<Record<ImageKey, string>>>({});
  const [fileError, setFileError] = useState('');

  useEffect(() => {
    const urls: Partial<Record<ImageKey, string>> = {};
    fields.forEach(({ key }) => {
      if (values[key]) urls[key] = URL.createObjectURL(values[key]!);
    });
    setPreviews(urls);
    return () => Object.values(urls).forEach((url) => URL.revokeObjectURL(url));
  }, [values]);

  function chooseFile(key: ImageKey, file: File | undefined) {
    if (!file) return;
    const allowsSvg = key === 'logoImage' && file.type === 'image/svg+xml';
    if (!RASTER_TYPES.includes(file.type) && !allowsSvg) {
      onChange(key, null);
      setFileError(key === 'logoImage' ? 'Use uma imagem JPEG, PNG, WebP ou SVG para a logo.' : 'Use uma imagem JPEG, PNG ou WebP.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      onChange(key, null);
      setFileError('Cada imagem pode ter no máximo 5 MB.');
      return;
    }
    setFileError('');
    onChange(key, file);
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-[23px]">
      {fields.map(({ key, label, src, accept, isLogo }) => {
        const imageUrl = previews[key] ?? existingUrls?.[key] ?? null;
        const selectedName = values[key]?.name;
        return (
          <div key={key} className="relative min-h-[88px] sm:min-h-[108px]">
            <Image src="/lojas/modal-editar/contorno-area-upload.svg" alt="" aria-hidden="true" fill className="pointer-events-none object-fill" />
            <input
              ref={(element) => { inputRefs.current[key] = element; }}
              type="file"
              accept={accept}
              disabled={disabled}
              onChange={(event) => {
                chooseFile(key, event.currentTarget.files?.[0]);
                event.currentTarget.value = '';
              }}
              className="sr-only"
              aria-label={label}
            />
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRefs.current[key]?.click()}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-xl px-4 py-3 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6a38f3] disabled:cursor-wait disabled:opacity-60"
              aria-label={`${imageUrl ? 'Alterar' : 'Adicionar'}: ${label}`}
            >
              {imageUrl ? <img src={imageUrl} alt="" aria-hidden="true" className="absolute inset-2 h-[calc(100%-16px)] w-[calc(100%-16px)] object-contain opacity-20" /> : null}
              {!imageUrl && <Image src={src} alt="" aria-hidden="true" width={46} height={58} className="h-[34px] w-auto" />}
              <span className={`relative z-10 rounded px-2 text-xs font-light sm:text-[14px] ${imageUrl ? 'bg-[#ededed]/90' : ''}`}>
                {selectedName ? `Imagem selecionada: ${selectedName}` : imageUrl ? `Imagem atual. Clique para alterar. ${label}` : label}
                {isLogo && <span className="sr-only"> Formatos aceitos: JPEG, PNG, WebP ou SVG.</span>}
              </span>
              {!imageUrl && <ImagePlus aria-hidden="true" className="absolute right-3 top-3 h-5 w-5 text-[#6a38f3]" />}
            </button>
            {values[key] && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange(key, null)}
                aria-label={`Desfazer seleção de ${label}`}
                className="absolute right-2 top-2 z-20 grid h-7 w-7 place-items-center rounded-full bg-white text-black shadow focus-visible:outline-2 focus-visible:outline-[#6a38f3] disabled:opacity-50"
              >
                <X aria-hidden="true" size={16} />
              </button>
            )}
          </div>
        );
      })}
      {fileError && <p role="alert" className="text-center text-sm text-red-700">{fileError}</p>}
    </div>
  );
}
