import { useEffect, useMemo, useState } from 'react';
import { nanocoreSpec } from '@nanocore/protocol';
import './LibraryStudio.css';

type Recipe = {
  id: string; name: string; style: string; description: string;
  chain: string[]; status: 'creative'; note: string;
};

const SAVED_RECIPES_KEY = 'nanocore-editor.library.saved-recipes';
// Synth Mode is a separate firmware 1.2 mode, not one of the eight reorderable chain blocks.
const libraryBlocks = [...nanocoreSpec.blocks, nanocoreSpec.synth];

const recipes: Recipe[] = [
  { id: 'drop-d-whammy', name: 'Drop D + Whammy feel', style: 'Pitch / Alternative', description: 'Un punto di partenza per riff con pitch-shift. Non replica un Whammy con controllo d’espressione nativo.', chain: ['FX2 · Pitch', 'MOD · Chorus'], status: 'creative', note: 'Valori e assegnazione expression da configurare e verificare sul dispositivo.' },
  { id: 'ambient-clean', name: 'Ambient clean', style: 'Ambient', description: 'Suono pulito largo con modulazione e coda spaziosa.', chain: ['AMP · clean platform', 'CAB · 2×12', 'MOD · Chorus', 'DEL · Digital', 'REV · Hall'], status: 'creative', note: 'Catena concettuale: modelli e valori esatti dipendono dal firmware e dalla mappatura verificata.' },
  { id: 'tight-metal', name: 'Tight modern rhythm', style: 'Metal', description: 'Impostazione orientativa per ritmiche compatte e definite.', chain: ['FX1 · Gate', 'FX2 · Overdrive', 'AMP · high gain', 'CAB · 4×12', 'EQ · 6-band'], status: 'creative', note: 'Non è un preset factory. Regola gate e gain in base a chitarra, pickup e volume.' },
  { id: 'lofi-texture', name: 'Lo-fi texture', style: 'Experimental', description: 'Ricerca di texture degradate e movimento, senza promettere un bitcrusher nativo.', chain: ['FX2 · Fuzz', 'MOD · Phaser', 'DEL · Tape-style', 'REV · Plate'], status: 'creative', note: 'Ricetta creativa: verificare i nomi disponibili nel catalogo firmware 1.2 prima di applicarla.' },
];

export function LibraryStudio() {
  const [section, setSection] = useState<'effects' | 'recipes'>('effects');
  const [query, setQuery] = useState('');
  const [blockFilter, setBlockFilter] = useState('all');
  const [selected, setSelected] = useState<{ blockId: string; typeId: number } | null>(null);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [saved, setSaved] = useState<string[]>(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(SAVED_RECIPES_KEY) ?? '[]');
      return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try { localStorage.setItem(SAVED_RECIPES_KEY, JSON.stringify(saved)); } catch { /* storage may be unavailable */ }
  }, [saved]);
  const effects = useMemo(() => libraryBlocks.flatMap((block) =>
    block.types.map((type) => ({ blockId: block.id, blockName: block.name, typeId: type.id, type }))
  ).filter((item) =>
    (blockFilter === 'all' || item.blockId === blockFilter) &&
    (item.type.name.toLowerCase().includes(query.toLowerCase()) ||
      (item.type.description ?? '').toLowerCase().includes(query.toLowerCase()))
  ), [query, blockFilter]);
  const detail = selected ? (() => {
    const block = libraryBlocks.find((item) => item.id === selected.blockId);
    const type = block?.types.find((item) => item.id === selected.typeId);
    return block && type ? { block, type, params: [...(block.commonParams ?? []), ...type.params] } : null;
  })() : null;

  return <section className="library-studio">
    <header className="library-studio__header">
      <div><p className="library-studio__eyebrow">NANOCORE ONLINE STUDIO · LIBRARY</p><h2 className="panel-title">Libreria effetti e ricette</h2>
      <p className="panel-hint">Catalogo informativo separato dai controlli MIDI: nessuna modifica viene inviata al pedale da questa sezione. Synth Mode è mostrato separatamente dalla catena a 8 blocchi.</p></div>
      <span className="library-studio__firmware">Profilo target: firmware 1.2</span>
    </header>
    <div className="library-studio__tabs">
      <button className={section === 'effects' ? 'is-active' : ''} onClick={() => setSection('effects')}>Effetti e schede</button>
      <button className={section === 'recipes' ? 'is-active' : ''} onClick={() => setSection('recipes')}>Browser ricette</button>
    </div>
    {section === 'effects' ? <div className="library-studio__grid">
      <div className="library-studio__catalog">
        <div className="library-studio__filters">
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cerca effetto o descrizione…" aria-label="Cerca effetto" />
          <select value={blockFilter} onChange={(e) => setBlockFilter(e.target.value)} aria-label="Filtra blocco">
            <option value="all">Tutti i blocchi</option>{libraryBlocks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>
        <div className="library-studio__effect-list">
          {effects.map((item) => <button key={item.blockId + item.typeId} className={selected?.blockId === item.blockId && selected.typeId === item.typeId ? 'library-studio__effect is-selected' : 'library-studio__effect'} onClick={() => setSelected({ blockId: item.blockId, typeId: item.typeId })}>
            <span className="library-studio__photo-placeholder"><span>FOTO</span><small>da verificare</small></span>
            <span><strong>{item.type.name}</strong><small>{item.blockName} · ID {item.typeId}</small></span>
          </button>)}
          {effects.length === 0 && <p className="panel-hint">Nessun risultato.</p>}
        </div>
      </div>
      <article className="library-studio__detail">
        {detail ? <>
          <div className="library-studio__detail-photo"><span>Foto prodotto non ancora verificata</span><small>Non mostriamo immagini generiche o attribuzioni non confermate.</small></div>
          <p className="library-studio__eyebrow">{detail.block.name} · TIPO {detail.type.id}</p>
          <h3>{detail.type.name}</h3><p>{detail.type.description || 'Descrizione non disponibile nella specifica.'}</p>
          {detail.block.warning && <p className="library-studio__note">{detail.block.warning}</p>}
          {detail.type.note && <p className="library-studio__note">{detail.type.note}</p>}
          <h4>Parametri documentati nel catalogo</h4>
          {detail.params.length ? <dl className="library-studio__params">{detail.params.map((p) => <div key={p.id}><dt>{p.label || p.id}</dt><dd>{p.kind === 'range' ? `${p.min} – ${p.max} ${p.unit || ''}` : p.options.join(' / ')}</dd></div>)}</dl> : <p className="panel-hint">Nessun parametro esposto per questo tipo.</p>}
          <p className="library-studio__source">Fonte tecnica: specifica dati del progetto. Associazione al prodotto reale e fotografia: da verificare.</p>
        </> : <div className="library-studio__empty"><h3>Seleziona un effetto</h3><p>Apri una scheda per consultare descrizione e parametri.</p></div>}
      </article>
    </div> : <div className="library-studio__recipes">
      <div className="library-studio__recipe-list">{recipes.map((r) => <button key={r.id} className={recipe?.id === r.id ? 'library-studio__recipe is-selected' : 'library-studio__recipe'} onClick={() => setRecipe(r)}>
        <span><strong>{r.name}</strong><small>{r.style} · Ricetta creativa</small></span><span>›</span>
      </button>)}</div>
      <article className="library-studio__detail">
        {recipe ? <>
          <p className="library-studio__eyebrow">{recipe.style} · RICETTA CREATIVA</p><h3>{recipe.name}</h3><p>{recipe.description}</p>
          <h4>Catena suggerita</h4><ol className="library-studio__chain">{recipe.chain.map((step, i) => <li key={step}><span>{i + 1}</span>{step}</li>)}</ol>
          <p className="library-studio__note">{recipe.note}</p>
          <button className="btn btn--accent" onClick={() => setSaved((prev) => prev.includes(recipe.id) ? prev.filter((id) => id !== recipe.id) : [...prev, recipe.id])}>{saved.includes(recipe.id) ? 'Rimuovi dai salvati' : 'Salva nella raccolta locale'}</button>
          <p className="library-studio__source">Salvataggio locale della ricetta descrittiva. Non applica la catena al dispositivo e non genera valori SysEx.</p>
        </> : <div className="library-studio__empty"><h3>Scegli una ricetta</h3><p>Le ricette sono idee sonore, non preset factory verificati.</p></div>}
      </article>
    </div>}
  </section>;
}
