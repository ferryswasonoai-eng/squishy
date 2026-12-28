// Visual bawaan. Semua gambar digambar sendiri (bukan salinan produk merek).
// [id, nama, bentuk, warna, detail, wajah, bahan]
// bahan: kosong = gel kaca; 'silicone' = silikon pejal mengilap; 'clear' = resin bening.
const rows = [
  // Ditiru dari rekaman gel milik pengguna.
  ['gel-pink', 'Gel Pink', 'gelball', '#ff4f9e', 'knot', 'none'],
  ['bao-blue', 'Bao Biru', 'dumpling', '#3f9df0', 'pleats', 'happy'],
  ['bao-white', 'Bao Susu', 'dumpling', '#fbf7ee', 'pleats', 'happy'],
  ['bao-purple', 'Bao Ubi', 'dumpling', '#b48be8', 'pleats', 'happy'],
  ['bao-pink', 'Bao Stroberi', 'dumpling', '#ff8fc7', 'pleats', 'happy'],
  ['bao-green', 'Bao Pandan', 'dumpling', '#8fdd63', 'pleats', 'happy'],
  ['bao-red', 'Bao Merah', 'dumpling', '#f2464b', 'pleats', 'happy'],
  // Squishy silikon/resin hiperrealistis (acuan: foto produk milik pengguna; bentuk dan warna digambar sendiri, tanpa merek/tulisan).
  ['strawberry', 'Stroberi', 'strawberry', '#e01420', 'calyx', 'none', 'silicone'],
  ['mango', 'Mangga', 'mango', '#78a63a', 'mango', 'none', 'silicone'],
  ['apple', 'Apel Bening', 'apple', '#ff8fb5', 'stem', 'none', 'clear'],
  ['bread', 'Roti Tawar', 'bread', '#f6cf73', 'crust', 'none', 'silicone'],
  ['mystery', 'Kotak Misteri', 'puck', '#efc57a', 'question', 'none', 'silicone'],
  ['cheese', 'Keju Bolong', 'cheese', '#ffc931', 'holes', 'none', 'silicone'],
  ['ball-clear', 'Bola Bening', 'round', '#3aa8ee', 'gloss', 'none', 'clear'],
  ['cube', 'Nice Cube', 'cube', '#5fd6d0', 'gloss', 'happy'],
  ['gumdrop', 'Gumdrop', 'gumdrop', '#ff7a45', 'sugar', 'wink'],
  ['mochi', 'Mochi', 'mochi', '#ffd9e6', 'powder', 'sleepy'],
  ['globble', 'Bola Lengket', 'round', '#4cd964', 'gloss', 'wow'],
  ['paw', 'Cakar Kucing', 'round', '#fff0e6', 'paw', 'none'],
  ['cat', 'Kucing', 'cat', '#ffb066', 'whisker', 'happy'],
  ['bear', 'Beruang', 'bear', '#b98259', 'muzzle', 'happy'],
  ['peach', 'Persik', 'peach', '#ff9e8a', 'leaf', 'happy'],
  ['donut', 'Donat', 'round', '#f59ac1', 'sprinkles', 'happy'],
  ['star', 'Bintang', 'star', '#ffd23f', 'gloss', 'wow'],
  ['cloud', 'Awan', 'cloud', '#bfe3ff', 'gloss', 'sleepy'],
  // Terinspirasi video referensi "food fidgets".
  ['grape', 'Anggur Jeli', 'grape', '#8b3fd6', 'leaf', 'happy'],
  ['pineapple', 'Nanas Jeli', 'pineapple', '#c9d92f', 'crown', 'wink'],
  ['orangegel', 'Gel Manik', 'round', '#ff9a1f', 'beads', 'none'],
  ['avocado', 'Alpukat', 'avocado', '#9ed65a', 'pit', 'happy'],
  ['carrot', 'Wortel Lentur', 'carrot', '#ff7a1a', 'crown', 'happy'],
  ['banana', 'Pisang', 'banana', '#ffd92e', 'gloss', 'happy'],
  ['pop-melon', 'Pop-it Semangka', 'watermelon', '#ef3340', 'popit', 'none'],
  ['pop-ice', 'Pop-it Es Krim', 'icecream', '#ffe3a3', 'popit', 'none'],
  ['pop-nanas', 'Pop-it Nanas', 'pineapplepop', '#ffd21f', 'popit', 'none'],
];

export const CATALOG = rows.map(([id, name, shape, color, detail, face, material]) => ({ id, name, shape, color, detail, face, ...(material && { material }) }));

export const SHAPES = ['dumpling', 'round', 'mochi', 'cube', 'block', 'bread', 'gumdrop', 'peach', 'cat', 'bear', 'star', 'cloud', 'grape', 'strawberry', 'pineapple', 'avocado', 'carrot', 'banana', 'gelball', 'mango', 'apple', 'puck', 'cheese'];
export const FACES = ['happy', 'wink', 'sleepy', 'wow', 'grumpy', 'smug'];
export const DETAILS = ['pleats', 'gloss', 'sprinkles', 'holes', 'glasses', 'mustache', 'whisker', 'beads'];
export const COLORS = ['#3f9df0', '#ff8fc7', '#8fdd63', '#b48be8', '#f2464b', '#ffc83d', '#fbf7ee', '#5fd6d0', '#ff7a45', '#9aa4b2'];
