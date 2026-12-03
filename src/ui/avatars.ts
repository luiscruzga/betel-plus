/**
 * Avatares por defecto: ilustraciones libres de DiceBear (https://www.dicebear.com), servidas como PNG.
 * Estilos usados y sus licencias: Adventurer, Lorelei, Notionists, Open Peeps, Micah, Big Smile, Croodles (CC BY 4.0 / CC0),
 * Bottts, Fun Emoji, Thumbs, Pixel Art (libres para uso). Atribuciones en el README.
 */
export type AvatarPreset = { id: string; url: string; group: string };

const groups: { group: string; style: string; seeds: string[]; extra?: string }[] = [
  { group: 'Personas', style: 'adventurer', seeds: ['Maite', 'Benja', 'Anto', 'Vicho', 'Isi', 'Lucas', 'Emilia', 'Gaspar'] },
  { group: 'Personas', style: 'lorelei', seeds: ['Sofi', 'Mati', 'Amanda', 'Tomi', 'Flor', 'Joaco'] },
  { group: 'Trazo', style: 'notionists', seeds: ['Cata', 'Nico', 'Pascale', 'Rai', 'Trini', 'Seba'] },
  { group: 'Trazo', style: 'open-peeps', seeds: ['Fran', 'Dani', 'Javi', 'Cote', 'Pipe', 'Rena'] },
  { group: 'Trazo', style: 'micah', seeds: ['Agus', 'Coni', 'Diego', 'Maca', 'Pablo', 'Vale'] },
  { group: 'Divertidos', style: 'big-smile', seeds: ['Recreo', 'Colacion', 'Timbre', 'Pizarra', 'Mochila', 'Estuche'] },
  { group: 'Divertidos', style: 'fun-emoji', seeds: ['Siete', 'Azul', 'Feriado', 'Viernes', 'Kiosko', 'Paseo'] },
  { group: 'Divertidos', style: 'croodles', seeds: ['Tiza', 'Goma', 'Regla', 'Compas', 'Plumon', 'Cuaderno'] },
  { group: 'Robots', style: 'bottts', seeds: ['Abaco', 'Pixel', 'Tuerca', 'Bit', 'Motor', 'Chip'] },
  { group: 'Robots', style: 'thumbs', seeds: ['Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis'] },
  { group: 'Pixel', style: 'pixel-art', seeds: ['Arcade', 'Nivel', 'Moneda', 'Jefe', 'Vida', 'Turbo'] },
];

const backgrounds = 'backgroundColor=e2e8fb,fbe4e0,ddf0e4,f8ebcb,ffdd55,ece8dc';

export const avatarPresets: AvatarPreset[] = groups.flatMap((g) =>
  g.seeds.map((seed) => ({
    id: `${g.style}:${seed}`,
    group: g.group,
    url: `https://api.dicebear.com/9.x/${g.style}/png?seed=${encodeURIComponent(seed)}&size=160&radius=50&${backgrounds}`,
  })),
);

export const avatarGroups = [...new Set(groups.map((g) => g.group))];
