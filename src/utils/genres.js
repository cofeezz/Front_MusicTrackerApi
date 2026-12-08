export const GENRES = [
  { value: 'POP', label: 'Pop' },
  { value: 'ROCK', label: 'Rock' },
  { value: 'HIP_HOP', label: 'Hip hop' },
  { value: 'ELECTRONIC', label: 'Eletrônica' },
  { value: 'INDIE', label: 'Indie' },
  { value: 'MPB', label: 'MPB' },
  { value: 'JAZZ', label: 'Jazz' },
  { value: 'OTHER', label: 'Outro' },
];

export function genreLabel(value) {
  const found = GENRES.find((genre) => genre.value === value);
  return found ? found.label : value || '';
}
