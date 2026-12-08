'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Ellipse, Group, Image as KonvaImage, Layer, Line, Path, Rect, Stage, Text, Transformer } from 'react-konva';
import type Konva from 'konva';
import { useStore, type StoreApi } from 'zustand';
import { Copy, FlipHorizontal2, Grid2x2Plus, ImageUp, Maximize2, Minus, Plus, RotateCw, Save, SquareDashedMousePointer, Trash2 } from 'lucide-react';
import { DashboardNotice, ghostButton, primaryButton } from '@/components/workspace/DashboardKit';
import ColorField from '@/components/ui/ColorField';
import Select from '@/components/ui/Select';
import { SECTION_SHAPES, SHAPE_PRESETS, curvePath, curveThickness, labelFlip, readableText, visible, type DraftShape, type Rect as Box, type SeatMapDraft } from '@/lib/seatMap';
import { imageToDraft } from '@/lib/seatMapImport';
import { readPixels } from './seatMapImage';
import type { SeatMapEditorState } from '@/stores/seatMapEditorStore';
import type { OrganizerTicket, SeatShapeType } from '@/types/dashboard';
import OrganizerConfirmDialog from './OrganizerConfirmDialog';
import OrganizerField, { organizerInput } from './OrganizerField';

// Canvas tidak membaca CSS variable; nilai ini salinan token Tixo di globals.css.
const color = {
  ink: '#09090B', paper: '#F4F4F5', white: '#FFFFFF', line: '#E4E4E7', mute: '#A1A1AA',
  blaze: '#FF4D00', success: '#FF4D00', grid: '#E4E4E7',
};
const GRID = 50;
const MIN_SCALE = 0.1;
const MAX_SCALE = 4;
type View = { scale: number; x: number; y: number };

export default function OrganizerSeatMapEditor({ store, tickets, backdrop }: { store: StoreApi<SeatMapEditorState>; tickets: OrganizerTicket[]; backdrop?: string | null }) {
  const state = useStore(store);
  const { draft, selectedSection, selectedSeats, selectedShape } = state;
  const shapeNodes = useRef(new Map<string, Konva.Group>());
  const transformer = useRef<Konva.Transformer>(null);
  const sectionTransformer = useRef<Konva.Transformer>(null);
  const sectionNodes = useRef(new Map<string, Konva.Group>());
  const container = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 800, height: 560 });
  // null = pas layar; dihitung saat render sehingga ikut ukuran wadah dan denah.
  const [manualView, setView] = useState<View | null>(null);
  const [block, setBlock] = useState({ rows: 4, cols: 10 });
  const [imported, setImported] = useState<SeatMapDraft | null>(null);
  const [importing, setImporting] = useState(false);
  const [importNote, setImportNote] = useState<{ error: boolean; text: string } | null>(null);
  const [loadedBackdrop, setLoadedBackdrop] = useState<{ src: string; image: HTMLImageElement } | null>(null);
  const [backdropOpacity, setBackdropOpacity] = useState(50);
  const backdropImage = backdrop && loadedBackdrop?.src === backdrop ? loadedBackdrop.image : null;
  const selected = useMemo(() => new Set(selectedSeats), [selectedSeats]);
  const section = draft.sections.find((item) => item.key === selectedSection);
  const shape = draft.shapes.find((item) => item.key === selectedShape);
  const ticketColors = new Map(tickets.map((ticket) => [String(ticket.id), ticket.color]));
  const shapeTypes = Object.keys(SHAPE_PRESETS) as SeatShapeType[];
  const ticketOptions = [{ value: '', label: 'Tanpa kelas tiket' }, ...tickets.map((ticket) => ({ value: String(ticket.id), label: ticket.name }))];

  const fitScale = Math.min(size.width / draft.width, size.height / draft.height) * 0.92;
  const view = manualView ?? { scale: fitScale, x: (size.width - draft.width * fitScale) / 2, y: (size.height - draft.height * fitScale) / 2 };
  const fit = () => setView(null);

  useEffect(() => {
    const node = container.current!;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: window.innerWidth < 640 ? 420 : 560 });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Transformer (ubah ukuran dan putar) menempel pada elemen yang dipilih.
  useEffect(() => {
    const node = selectedShape ? shapeNodes.current.get(selectedShape) : undefined;
    transformer.current?.nodes(node ? [node] : []);
    transformer.current?.getLayer()?.batchDraw();
  }, [selectedShape, draft.shapes]);

  useEffect(() => {
    const node = selectedSection ? sectionNodes.current.get(selectedSection) : undefined;
    sectionTransformer.current?.nodes(node ? [node] : []);
    sectionTransformer.current?.getLayer()?.batchDraw();
  }, [selectedSection, draft.sections]);

  useEffect(() => {
    if (!backdrop) return;
    const image = new window.Image();
    image.onload = () => setLoadedBackdrop({ src: backdrop, image });
    image.src = backdrop;
    return () => { image.onload = null; };
  }, [backdrop]);

  // Gambar latar dipaskan (contain) ke kanvas denah; hanya panduan menjiplak, tidak ikut disimpan.
  const backdropFit = backdropImage && (() => {
    const k = Math.min(draft.width / backdropImage.width, draft.height / backdropImage.height);
    return { width: backdropImage.width * k, height: backdropImage.height * k, x: (draft.width - backdropImage.width * k) / 2, y: (draft.height - backdropImage.height * k) / 2 };
  })();

  useEffect(() => {
    if (!state.dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [state.dirty]);

  // Viewport dalam koordinat denah untuk culling.
  const viewport: Box = { x: -view.x / view.scale, y: -view.y / view.scale, width: size.width / view.scale, height: size.height / view.scale };
  const shownSections = visible(draft.sections, viewport);
  // Elemen berputar: culling memakai kotak pembatas yang diperbesar agar sudutnya tidak terpotong.
  const shownShapes = draft.shapes.filter((item) => visible([{ ...item, x: item.x - item.width / 2, y: item.y - item.height / 2, width: item.width * 2, height: item.height * 2 }], viewport).length);
  const shownSeats = visible(draft.seats, viewport);
  const showSeatLabels = view.scale * 28 >= 20;

  const gridLines: number[][] = [];
  {
    const startX = Math.max(0, Math.floor(viewport.x / GRID) * GRID);
    const endX = Math.min(draft.width, viewport.x + viewport.width);
    const startY = Math.max(0, Math.floor(viewport.y / GRID) * GRID);
    const endY = Math.min(draft.height, viewport.y + viewport.height);
    for (let x = startX; x <= endX; x += GRID) gridLines.push([x, Math.max(0, viewport.y), x, endY]);
    for (let y = startY; y <= endY; y += GRID) gridLines.push([Math.max(0, viewport.x), y, endX, y]);
  }

  function zoomBy(factor: number, anchor = { x: size.width / 2, y: size.height / 2 }) {
    setView((previous) => {
      const current = previous ?? view;
      const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, current.scale * factor));
      const mapX = (anchor.x - current.x) / current.scale;
      const mapY = (anchor.y - current.y) / current.scale;
      return { scale, x: anchor.x - mapX * scale, y: anchor.y - mapY * scale };
    });
  }

  function onWheel(event: Konva.KonvaEventObject<WheelEvent>) {
    event.evt.preventDefault();
    const pointer = event.target.getStage()!.getPointerPosition()!;
    zoomBy(event.evt.deltaY > 0 ? 1 / 1.12 : 1.12, pointer);
  }

  // Dipanggil saat drag berjalan dan selesai agar culling mengikuti posisi kanvas.
  function onStageDragEnd(event: Konva.KonvaEventObject<DragEvent>) {
    if (event.target === event.target.getStage()) setView({ scale: view.scale, x: event.target.x(), y: event.target.y() });
  }

  function clearOnEmpty(event: Konva.KonvaEventObject<MouseEvent | TouchEvent>) {
    if (event.target === event.target.getStage() || event.target.name() === 'canvas') {
      state.selectSection(null);
      state.selectShape(null);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest('input, textarea, button, [role="combobox"]')) return;
    if ((event.key === 'Delete' || event.key === 'Backspace') && selectedSeats.length) {
      event.preventDefault();
      state.deleteSelectedSeats();
    } else if ((event.key === 'Delete' || event.key === 'Backspace') && selectedShape) {
      event.preventDefault();
      state.deleteShape(selectedShape);
    } else if (event.key === 'Escape') {
      state.selectSection(null);
    }
  }

  async function importImage(file: File | undefined) {
    if (!file) return;
    setImporting(true);
    setImportNote(null);
    try {
      const result = imageToDraft(await readPixels(file));
      if (!result.seats.length) {
        setImportNote({ error: true, text: 'Tidak ada kursi yang terdeteksi. Pakai denah digital berwarna dengan latar polos, bukan foto.' });
      } else if (draft.seats.length || draft.shapes.length) {
        setImported(result);
      } else {
        applyImport(result);
      }
    } catch {
      setImportNote({ error: true, text: 'Gambar tidak bisa dibaca. Pakai file PNG, JPG, atau WebP.' });
    } finally {
      setImporting(false);
    }
  }

  function applyImport(result: SeatMapDraft) {
    state.replaceDraft(result);
    setImported(null);
    fit();
    setImportNote({ error: false, text: `Terdeteksi ${result.seats.length} kursi di ${result.sections.length} area dan ${result.shapes.length} elemen. Periksa, rapikan, lalu simpan.` });
  }

  const center = () => ({ x: viewport.x + viewport.width / 2 - 180, y: viewport.y + viewport.height / 2 - 110 });
  const tool = 'grid size-10 cursor-pointer place-items-center rounded-sm border border-ink/10 bg-white text-ink hover:border-blaze focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze';

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={primaryButton} onClick={() => state.addSection(center())}>
            <Plus aria-hidden="true" className="size-4" />Tambah area
          </button>
          <button type="button" className={ghostButton} onClick={() => state.addSeat(selectedSection, { x: viewport.x + viewport.width / 2, y: viewport.y + viewport.height / 2 })}>
            <Plus aria-hidden="true" className="size-4" />{section ? `Tambah kursi ke ${section.label}` : 'Tambah kursi'}
          </button>
          <div className="flex gap-1.5">
            <button type="button" aria-label="Perkecil kanvas" className={tool} onClick={() => zoomBy(1 / 1.25)}><Minus aria-hidden="true" className="size-4" /></button>
            <button type="button" aria-label="Perbesar kanvas" className={tool} onClick={() => zoomBy(1.25)}><Plus aria-hidden="true" className="size-4" /></button>
            <button type="button" aria-label="Pas-kan denah ke layar" className={tool} onClick={fit}><Maximize2 aria-hidden="true" className="size-4" /></button>
          </div>
          <input
            id="seat-map-import"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="peer sr-only"
            disabled={importing}
            onChange={(event) => { void importImage(event.target.files?.[0]); event.target.value = ''; }}
          />
          <label htmlFor="seat-map-import" className={`${ghostButton} peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blaze peer-disabled:opacity-55`}>
            <ImageUp aria-hidden="true" className="size-4" />{importing ? 'Membaca gambar…' : 'Impor dari gambar'}
          </label>
          {backdropImage && (
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink/70">
              Latar gambar
              <input
                type="range"
                min={0}
                max={100}
                step={10}
                value={backdropOpacity}
                onChange={(event) => setBackdropOpacity(Number(event.target.value))}
                aria-valuetext={backdropOpacity ? `${backdropOpacity}%` : 'Disembunyikan'}
                className="w-24 accent-blaze"
              />
            </label>
          )}
          <span className="ml-auto text-xs text-ink/60" aria-live="polite">
            {state.saving ? 'Menyimpan…' : state.dirty ? 'Ada perubahan belum disimpan' : 'Semua perubahan tersimpan'}
          </span>
          <button type="button" className={primaryButton} disabled={state.saving || !state.dirty} onClick={() => void state.save()}>
            <Save aria-hidden="true" className="size-4" />{state.saving ? 'Menyimpan…' : 'Simpan denah'}
          </button>
        </div>
        {/* Palet elemen: klik untuk menaruh di tengah layar, lalu seret, ubah ukuran, atau putar. */}
        <div role="group" aria-label="Tambah elemen denah" className="flex flex-wrap gap-1.5 rounded-md border border-ink/10 bg-white p-1.5">
          {shapeTypes.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => state.addShape(type, { x: viewport.x + viewport.width / 2, y: viewport.y + viewport.height / 2 })}
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-sm px-2.5 text-xs font-semibold text-ink transition-colors hover:bg-paper focus-visible:outline-2 focus-visible:outline-blaze"
            >
              <ShapeIcon type={type} />
              {SHAPE_PRESETS[type].name}
            </button>
          ))}
        </div>
        {importNote && <DashboardNotice error={importNote.error}>{importNote.text}</DashboardNotice>}
        {imported && (
          <OrganizerConfirmDialog
            title="Ganti denah dengan hasil impor?"
            description={`Terdeteksi ${imported.seats.length} kursi. Denah yang sedang dibuka akan diganti; perubahan baru tersimpan setelah kamu menekan Simpan denah.`}
            action="Ganti"
            busy={false}
            onConfirm={() => applyImport(imported)}
            onCancel={() => setImported(null)}
          />
        )}
        {state.error && <DashboardNotice error>{state.error}{Object.values(state.fieldErrors)[0] ? `: ${Object.values(state.fieldErrors)[0]}` : ''}</DashboardNotice>}

        <div
          ref={container}
          tabIndex={0}
          role="application"
          aria-label="Kanvas denah kursi. Seret untuk menggeser, scroll untuk zoom, Delete untuk menghapus kursi terpilih."
          onKeyDown={onKeyDown}
          className="overflow-hidden rounded-md border border-ink/10 bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blaze"
        >
          <Stage
            width={size.width}
            height={size.height}
            x={view.x}
            y={view.y}
            scaleX={view.scale}
            scaleY={view.scale}
            draggable
            onWheel={onWheel}
            onDragMove={onStageDragEnd}
            onDragEnd={onStageDragEnd}
            onMouseDown={clearOnEmpty}
            onTouchStart={clearOnEmpty}
          >
            <Layer>
              <Rect name="canvas" width={draft.width} height={draft.height} fill={color.white} shadowColor={color.ink} shadowOpacity={0.08} shadowBlur={24} />
              {backdropFit && backdropOpacity > 0 && <KonvaImage image={backdropImage} {...backdropFit} opacity={backdropOpacity / 100} listening={false} />}
              {gridLines.map((points) => <Line key={points.join()} points={points} stroke={color.grid} strokeWidth={1 / view.scale} listening={false} />)}
            </Layer>
            <Layer>
              {shownShapes.map(renderShape)}
              <Transformer
                ref={transformer}
                rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
                borderStroke={color.blaze}
                anchorStroke={color.blaze}
                anchorFill={color.white}
                anchorSize={9}
                keepRatio={false}
                boundBoxFunc={(oldBox, newBox) => (newBox.width < 20 || newBox.height < 20 ? oldBox : newBox)}
              />
            </Layer>
            <Layer>
              {shownSections.map((item) => {
                const active = item.key === selectedSection;
                return (
                  <Group
                    key={item.key}
                    draggable
                    onDragEnd={(event) => {
                      if (event.target !== event.currentTarget) return;
                      state.moveSection(item.key, item.x + event.target.x(), item.y + event.target.y());
                      event.target.position({ x: 0, y: 0 });
                    }}
                  >
                    {/* Outline + label diputar terhadap pusat area; kursi digambar terpisah dengan posisi absolut. */}
                    <Group
                      x={item.x + item.width / 2}
                      y={item.y + item.height / 2}
                      rotation={item.rotation}
                      ref={(node) => { if (node) sectionNodes.current.set(item.key, node); else sectionNodes.current.delete(item.key); }}
                      onClick={() => state.selectSection(item.key)}
                      onTap={() => state.selectSection(item.key)}
                      onTransformEnd={(event) => {
                        const node = event.target;
                        const width = Math.max(80, Math.round(item.width * node.scaleX()));
                        const height = Math.max(60, Math.round(item.height * node.scaleY()));
                        node.scale({ x: 1, y: 1 });
                        // Ukuran diubah tanpa menskalakan kursi; rotasi ikut memutar posisi kursi.
                        state.updateSection(item.key, { x: Math.round(node.x() - width / 2), y: Math.round(node.y() - height / 2), width, height });
                        if (Math.round(node.rotation()) !== item.rotation) state.rotateSection(item.key, Math.round(node.rotation()));
                      }}
                    >
                      {(() => {
                        const outline = { fill: color.paper, stroke: active ? color.blaze : color.line, strokeWidth: active ? 3 / view.scale : 1.5 / view.scale };
                        if (item.shape === 'circle') return <Ellipse radiusX={item.width / 2} radiusY={item.height / 2} {...outline} />;
                        if (item.shape === 'curve' || item.shape === 'curve-flip') {
                          const flip = item.shape === 'curve-flip';
                          return <Path x={flip ? item.width / 2 : -item.width / 2} y={-item.height / 2} scaleX={flip ? -1 : 1} data={curvePath(item.width, item.height)} {...outline} />;
                        }
                        return <Rect x={-item.width / 2} y={-item.height / 2} width={item.width} height={item.height} cornerRadius={10} {...outline} />;
                      })()}
                      {/* Label area non-kotak ditaruh di atas bentuk agar tidak tertimpa kursi. */}
                      <Text x={-item.width / 2 + 14} y={item.shape === 'rect' ? -item.height / 2 + 12 : -item.height / 2 - 24} text={item.label} fontSize={16} fontStyle="bold" fill={color.ink} listening={false} />
                    </Group>
                    {shownSeats.filter((seat) => seat.sectionKey === item.key).map(renderSeat)}
                  </Group>
                );
              })}
              {shownSeats.filter((seat) => !seat.sectionKey).map(renderSeat)}
              <Transformer
                ref={sectionTransformer}
                rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
                borderStroke={color.blaze}
                anchorStroke={color.blaze}
                anchorFill={color.white}
                anchorSize={9}
                keepRatio={false}
                boundBoxFunc={(oldBox, newBox) => (newBox.width < 40 * view.scale || newBox.height < 40 * view.scale ? oldBox : newBox)}
              />
            </Layer>
          </Stage>
        </div>
        <p className="text-xs text-ink/55">
          Seret area untuk memindahkan seluruh kursinya, Shift+klik untuk memilih beberapa kursi. Menampilkan {shownSeats.length} dari {draft.seats.length} kursi di layar.
        </p>
      </div>

      <aside aria-label="Pengaturan elemen terpilih" className="space-y-4 rounded-md border border-ink/10 bg-white p-4 xl:sticky xl:top-4 xl:self-start">
        {shape ? (
          <>
            <h3 className="font-display text-lg font-bold">{SHAPE_PRESETS[shape.type].name}</h3>
            <OrganizerField id="shape-label" label="Teks">
              <input id="shape-label" value={shape.label} onChange={(e) => state.updateShape(shape.key, { label: e.target.value })} className={organizerInput} />
            </OrganizerField>
            <ColorField id="shape-color" label="Warna" value={shape.color} onChange={(value) => state.updateShape(shape.key, { color: value })} />
            <div className="grid grid-cols-3 gap-3">
              <OrganizerField id="shape-width" label="Lebar">
                <SizeInput id="shape-width" min={20} value={shape.width} onCommit={(width) => state.updateShape(shape.key, { width })} />
              </OrganizerField>
              <OrganizerField id="shape-height" label="Tinggi">
                <SizeInput id="shape-height" min={20} value={shape.height} onCommit={(height) => state.updateShape(shape.key, { height })} />
              </OrganizerField>
              <OrganizerField id="shape-rotation" label="Putar (°)">
                <input id="shape-rotation" type="number" min={-360} max={360} value={Math.round(shape.rotation)} onChange={(e) => state.updateShape(shape.key, { rotation: Number(e.target.value) })} className={organizerInput} />
              </OrganizerField>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button type="button" className={`${ghostButton} px-2`} onClick={() => state.duplicateShape(shape.key)}><Copy aria-hidden="true" className="size-4" />Duplikat</button>
              <button type="button" className={`${ghostButton} px-2`} onClick={() => state.updateShape(shape.key, { rotation: (shape.rotation + 90) % 360 })}><RotateCw aria-hidden="true" className="size-4" />90°</button>
              <button type="button" className={`${ghostButton} px-2`} onClick={() => state.updateShape(shape.key, { rotation: (shape.rotation + 180) % 360 })}><FlipHorizontal2 aria-hidden="true" className="size-4" />Balik</button>
            </div>
            <p className="text-xs text-ink/55">
              {shape.type === 'curve'
                ? 'Lebar mengatur dalamnya lengkung, tinggi panjangnya. Duplikat lalu Balik untuk tribun di sisi seberang.'
                : 'Tarik titik di sudut untuk mengubah ukuran, titik atas untuk memutar.'}
            </p>
            <button type="button" className={`${ghostButton} w-full text-status-danger-bg`} onClick={() => state.deleteShape(shape.key)}>
              <Trash2 aria-hidden="true" className="size-4" />Hapus elemen
            </button>
          </>
        ) : section ? (
          <>
            <h3 className="font-display text-lg font-bold">Area terpilih</h3>
            <OrganizerField id="area-label" label="Nama area">
              <input id="area-label" value={section.label} onChange={(e) => state.updateSection(section.key, { label: e.target.value })} className={organizerInput} />
            </OrganizerField>
            <OrganizerField id="area-ticket" label="Kelas tiket">
              <Select id="area-ticket" variant="field" value={section.ticket_type_id ?? ''} onChange={(value) => state.updateSection(section.key, { ticket_type_id: value || null })} options={ticketOptions} />
            </OrganizerField>
            <div className="grid grid-cols-2 gap-3">
              <OrganizerField id="area-width" label="Lebar">
                <SizeInput id="area-width" min={80} value={section.width} onCommit={(width) => state.updateSection(section.key, { width })} />
              </OrganizerField>
              <OrganizerField id="area-height" label="Tinggi">
                <SizeInput id="area-height" min={60} value={section.height} onCommit={(height) => state.updateSection(section.key, { height })} />
              </OrganizerField>
            </div>
            <OrganizerField id="area-rotation" label="Putar (°)">
              <input id="area-rotation" type="number" min={-360} max={360} value={section.rotation} onChange={(e) => state.rotateSection(section.key, Number(e.target.value) || 0)} className={organizerInput} />
            </OrganizerField>
            <div className="grid grid-cols-3 gap-2">
              <button type="button" className={`${ghostButton} px-2`} onClick={() => state.duplicateSection(section.key)}><Copy aria-hidden="true" className="size-4" />Duplikat</button>
              <button type="button" className={`${ghostButton} px-2`} onClick={() => state.rotateSection(section.key, (section.rotation + 90) % 360)}><RotateCw aria-hidden="true" className="size-4" />90°</button>
              <button type="button" className={`${ghostButton} px-2`} onClick={() => state.rotateSection(section.key, (section.rotation + 180) % 360)}><FlipHorizontal2 aria-hidden="true" className="size-4" />Balik</button>
            </div>
            <div role="group" aria-label="Bentuk area" className="space-y-2">
              <p className="text-sm font-semibold">Bentuk area</p>
              <div className="grid grid-cols-2 gap-2">
                {SECTION_SHAPES.map(({ value, name }) => (
                  <button key={value} type="button" aria-pressed={section.shape === value} onClick={() => state.updateSection(section.key, { shape: value })} className={`${ghostButton} justify-start px-2 aria-pressed:border-blaze aria-pressed:bg-blaze/10`}>
                    <SectionShapeIcon shape={value} />{name}
                  </button>
                ))}
              </div>
            </div>
            {section.shape !== 'rect' && (
              <div className="space-y-2 rounded-md bg-paper p-3">
                <p className="text-xs text-ink/60">Kursi diisi otomatis mengikuti bentuk area. Atur lebar/tinggi dulu, lalu isi. Kursi lama di area ini akan diganti.</p>
                <button type="button" className={`${ghostButton} w-full`} onClick={() => state.fillSection(section.key)}>
                  <Grid2x2Plus aria-hidden="true" className="size-4" />Isi area dengan kursi
                </button>
              </div>
            )}
            {section.shape === 'rect' && <fieldset className="space-y-3 rounded-md bg-paper p-3">
              <legend className="sr-only">Tambah blok kursi</legend>
              <p className="text-sm font-semibold">Tambah blok kursi</p>
              <div className="grid grid-cols-2 gap-3">
                <OrganizerField id="block-rows" label="Baris">
                  <input id="block-rows" type="number" min={1} max={50} value={block.rows} onChange={(e) => setBlock({ ...block, rows: Number(e.target.value) })} className={`${organizerInput} bg-white`} />
                </OrganizerField>
                <OrganizerField id="block-cols" label="Kursi per baris">
                  <input id="block-cols" type="number" min={1} max={100} value={block.cols} onChange={(e) => setBlock({ ...block, cols: Number(e.target.value) })} className={`${organizerInput} bg-white`} />
                </OrganizerField>
              </div>
              <button type="button" className={`${ghostButton} w-full`} onClick={() => state.addSeatBlock(section.key, block.rows, block.cols)}>
                <Grid2x2Plus aria-hidden="true" className="size-4" />Tambah {block.rows * block.cols || 0} kursi
              </button>
            </fieldset>}
            <div className="flex flex-wrap gap-2">
              <button type="button" className={ghostButton} onClick={() => state.selectSeats(draft.seats.filter((seat) => seat.sectionKey === section.key).map((seat) => seat.key))}>
                <SquareDashedMousePointer aria-hidden="true" className="size-4" />Pilih kursi area
              </button>
              <button type="button" className={`${ghostButton} text-status-danger-bg`} onClick={() => state.deleteSection(section.key)}>
                <Trash2 aria-hidden="true" className="size-4" />Hapus area
              </button>
            </div>
          </>
        ) : selectedSeats.length ? (
          <>
            <h3 className="font-display text-lg font-bold">{selectedSeats.length} kursi dipilih</h3>
            <div role="group" aria-label="Status kursi" className="grid grid-cols-2 gap-2">
              <button type="button" className={ghostButton} onClick={() => state.setSelectedStatus('available')}>Tersedia</button>
              <button type="button" className={ghostButton} onClick={() => state.setSelectedStatus('blocked')}>Blokir</button>
            </div>
            <OrganizerField id="seat-ticket" label="Kelas tiket">
              <Select id="seat-ticket" variant="field" value="" placeholder="Ubah kelas tiket" onChange={(value) => state.setSelectedTicketType(value || null)} options={ticketOptions} />
            </OrganizerField>
            <button type="button" className={`${ghostButton} w-full text-status-danger-bg`} onClick={state.deleteSelectedSeats}>
              <Trash2 aria-hidden="true" className="size-4" />Hapus kursi
            </button>
          </>
        ) : (
          <>
            <h3 className="font-display text-lg font-bold">Kanvas</h3>
            <div className="grid grid-cols-2 gap-3">
              <OrganizerField id="canvas-width" label="Lebar">
                <input id="canvas-width" type="number" min={200} value={draft.width} onChange={(e) => state.setCanvasSize(Number(e.target.value), draft.height)} className={organizerInput} />
              </OrganizerField>
              <OrganizerField id="canvas-height" label="Tinggi">
                <input id="canvas-height" type="number" min={200} value={draft.height} onChange={(e) => state.setCanvasSize(draft.width, Number(e.target.value))} className={organizerInput} />
              </OrganizerField>
            </div>
            <ol className="list-decimal space-y-1.5 pl-4 text-sm text-ink/70">
              <li>Tambah area untuk tiap tribun atau zona.</li>
              <li>Pilih area, atur kelas tiket, lalu tambah blok kursi.</li>
              <li>Seret area atau kursi ke posisinya, lalu simpan denah.</li>
              <li>Butuh kursi satu per satu? Pilih area lalu klik Tambah kursi, atau tanpa area untuk kursi lepas.</li>
            </ol>
            <p className="text-xs text-ink/55">{draft.sections.length} area, {draft.seats.length} kursi.</p>
          </>
        )}
      </aside>
    </div>
  );

  // Grup berpusat di tengah elemen agar rotasi berporos di tengah.
  function renderShape(item: DraftShape) {
    const active = item.key === selectedShape;
    const isText = item.type === 'text';
    const textColor = isText ? item.color : readableText(item.color);
    const select = () => state.selectShape(item.key);
    return (
      <Group
        key={item.key}
        ref={(node) => { if (node) shapeNodes.current.set(item.key, node); else shapeNodes.current.delete(item.key); }}
        x={item.x + item.width / 2}
        y={item.y + item.height / 2}
        rotation={item.rotation}
        draggable
        onClick={select}
        onTap={select}
        onDragEnd={(event) => state.updateShape(item.key, { x: event.target.x() - item.width / 2, y: event.target.y() - item.height / 2 })}
        onTransformEnd={(event) => {
          const node = event.target;
          const width = Math.max(20, item.width * node.scaleX());
          const height = Math.max(20, item.height * node.scaleY());
          node.scale({ x: 1, y: 1 });
          state.updateShape(item.key, { width, height, rotation: node.rotation(), x: node.x() - width / 2, y: node.y() - height / 2 });
        }}
      >
        {item.type === 'curve' && <Path x={-item.width / 2} y={-item.height / 2} data={curvePath(item.width, item.height)} fill={item.color} stroke={active ? color.blaze : undefined} strokeWidth={2 / view.scale} />}
        {item.type === 'curve' ? null : item.type === 'circle'
          ? <Ellipse radiusX={item.width / 2} radiusY={item.height / 2} fill={item.color} stroke={active ? color.blaze : undefined} strokeWidth={2 / view.scale} />
          : !isText && <Rect x={-item.width / 2} y={-item.height / 2} width={item.width} height={item.height} cornerRadius={item.type === 'stage' ? 4 : 10} fill={item.color} opacity={item.type === 'standing' ? 0.85 : 1} />}
        {isText && <Rect x={-item.width / 2} y={-item.height / 2} width={item.width} height={item.height} fill={color.white} opacity={0.01} />}
        {item.label && (
          <Text x={item.type === 'curve' ? -item.width / 2 + curveThickness(item.width, item.height) / 2 : 0} y={0} offsetX={(item.type === 'curve' ? curveThickness(item.width, item.height) : item.width) / 2} offsetY={item.height / 2} rotation={labelFlip(item.rotation)} width={item.type === 'curve' ? curveThickness(item.width, item.height) : item.width} height={item.height} align="center" verticalAlign="middle" text={item.label} fontSize={item.type === 'stage' ? 26 : 16} fontStyle="bold" fill={textColor} listening={false} />
        )}
      </Group>
    );
  }

  function renderSeat(seat: SeatMapEditorState['draft']['seats'][number]) {
    const active = selected.has(seat.key);
    return (
      <Group key={seat.key}>
        <Rect
          x={seat.x}
          y={seat.y}
          width={seat.width}
          height={seat.height}
          cornerRadius={6}
          fill={seat.status === 'blocked' ? color.mute : (seat.ticket_type_id && ticketColors.get(seat.ticket_type_id)) || color.success}
          stroke={active ? color.blaze : undefined}
          strokeWidth={active ? 3 / view.scale : 0}
          draggable
          onDragStart={(event) => { event.cancelBubble = true; }}
          onDragMove={(event) => { event.cancelBubble = true; }}
          onDragEnd={(event) => {
            event.cancelBubble = true;
            state.moveSeat(seat.key, event.target.x(), event.target.y());
          }}
          onClick={(event) => { event.cancelBubble = true; state.selectSeats([seat.key], event.evt.shiftKey); }}
          onTap={(event) => { event.cancelBubble = true; state.selectSeats([seat.key]); }}
        />
        {showSeatLabels && (
          <Text x={seat.x} y={seat.y + seat.height / 2 - 5} width={seat.width} align="center" text={seat.label} fontSize={10} fontStyle="bold" fill={color.ink} listening={false} />
        )}
      </Group>
    );
  }
}

/** Pratinjau kecil bentuk dan warna elemen di palet. */
function ShapeIcon({ type }: { type: SeatShapeType }) {
  const fill = SHAPE_PRESETS[type].color;
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0">
      {type === 'curve' ? <path d={curvePath(10, 22)} transform="translate(7 1)" fill={fill} />
        : type === 'circle' ? <circle cx="12" cy="12" r="9" fill={fill} />
          : type === 'text' ? <text x="12" y="17" textAnchor="middle" fontSize="15" fontWeight="700" fill={fill}>T</text>
            : <rect x="2" y="6" width="20" height="12" rx="3" fill={fill} stroke="#09090B" strokeOpacity={0.15} />}
    </svg>
  );
}

function SectionShapeIcon({ shape }: { shape: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 shrink-0">
      {shape === 'rect' && <rect x="3" y="5" width="18" height="14" rx="2" className="fill-ink/15 stroke-ink" />}
      {shape === 'circle' && <circle cx="12" cy="12" r="9" className="fill-ink/15 stroke-ink" />}
      {shape.startsWith('curve') && <path d={curvePath(12, 22)} transform={shape === 'curve' ? 'translate(6 1)' : 'translate(18 1) scale(-1 1)'} className="fill-ink/15 stroke-ink" />}
    </svg>
  );
}

/** Kolom angka yang boleh kosong/kecil saat diketik; nilai < min baru dijepit saat kolom ditinggalkan. */
function SizeInput({ id, min, value, onCommit }: { id: string; min: number; value: number; onCommit: (value: number) => void }) {
  const [text, setText] = useState(String(Math.round(value)));
  const [synced, setSynced] = useState(value);
  // Ikuti perubahan dari kanvas (tarik/ubah ukuran).
  if (synced !== value) {
    setSynced(value);
    setText(String(Math.round(value)));
  }
  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      min={min}
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        const next = Number(e.target.value);
        if (e.target.value !== '' && next >= min) onCommit(next);
      }}
      onBlur={() => {
        const next = Math.max(min, Number(text) || 0);
        setText(String(next));
        if (next !== value) onCommit(next);
      }}
      className={organizerInput}
    />
  );
}
