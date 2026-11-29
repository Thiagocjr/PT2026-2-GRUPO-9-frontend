type Props = {
  categories: string[];
  value: string;
  onChange: (value: string) => void;
};

export default function FiltroCategoriaLojas({ categories, value, onChange }: Props) {
  return (
    <label className="relative block">
      <span className="sr-only">Filtrar por categoria</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="h-[50px] w-full appearance-none rounded-full bg-white px-8 pr-14 text-lg font-light text-[#a68aff] outline-none focus-visible:ring-2 focus-visible:ring-[#6a38f3]">
        <option value="">Filtros</option>
        {categories.map((category) => <option key={category} value={category}>{category}</option>)}
      </select>
      <span aria-hidden="true" className="pointer-events-none absolute right-5 top-1/2 -translate-y-[65%] rotate-45 border-b-2 border-r-2 border-[#a68aff] p-1.5" />
    </label>
  );
}
