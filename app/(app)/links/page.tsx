"use client";

import { ExternalLink, IdCard, Pencil, Pin, PinOff, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useData } from "@/components/app/data-provider";
import { Topo } from "@/components/app/topo";
import { Bento, BentoCard, Empty, PageHeader, Tag } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeUrl, shortDate } from "@/lib/format";
import type { ImportantLink } from "@/lib/types";

interface Seat { date: string; room: string; seat: string; pinned: boolean }

function parseSeat(notes: string): Seat {
  try {
    const raw = JSON.parse(notes) as Partial<Seat>;
    return { date: raw.date ?? "", room: raw.room ?? "", seat: raw.seat ?? "", pinned: raw.pinned === true };
  } catch {
    return { date: "", room: "", seat: "", pinned: false };
  }
}

function LinkDialog({ link, onClose }: { link: ImportantLink | null; onClose: () => void }) {
  const { add, patch, remove } = useData();
  const [title, setTitle] = useState(link?.title ?? "");
  const [url, setUrl] = useState(link?.url ?? "");
  const [notes, setNotes] = useState(link?.notes ?? "");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const clean = safeUrl(url);
    if (!clean) return toast.error("Enter a web address starting with https://");
    const row = { title: title.trim(), url: clean, notes: notes.trim(), category: "link" };
    if (link ? await patch("important_links", link.id, row) : await add("important_links", row)) onClose();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{link ? "Edit link" : "Add link"}</DialogTitle><DialogDescription>Saved privately to your account.</DialogDescription></DialogHeader>
        <form onSubmit={save} className="grid gap-4">
          <div className="grid gap-1.5"><Label htmlFor="l-t">Name</Label><Input id="l-t" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="l-u">Web address</Label><Input id="l-u" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" /></div>
          <div className="grid gap-1.5"><Label htmlFor="l-n">Note</Label><Input id="l-n" value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
          <div className="flex justify-between">
            {link ? <Button type="button" variant="destructive" onClick={() => { void remove("important_links", link.id); onClose(); }}><Trash2 /> Delete</Button> : <span />}
            <Button type="submit" disabled={!title.trim() || !url.trim()}>Save link</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SeatDialog({ row, onClose }: { row: ImportantLink | null; onClose: () => void }) {
  const { add, patch, remove } = useData();
  const [title, setTitle] = useState(row?.title ?? "");
  const [seat, setSeat] = useState(parseSeat(row?.notes ?? ""));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const data = { title: title.trim(), url: "", category: "seating", notes: JSON.stringify(seat) };
    if (row ? await patch("important_links", row.id, data) : await add("important_links", data)) onClose();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{row ? "Edit seat" : "Add seat"}</DialogTitle><DialogDescription>Where to be, and where to sit.</DialogDescription></DialogHeader>
        <form onSubmit={save} className="grid gap-4">
          <div className="grid gap-1.5"><Label htmlFor="s-t">Exam paper</Label><Input id="s-t" placeholder="Physics HL Paper 1" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="s-d">Date</Label><Input id="s-d" type="date" value={seat.date} onChange={(e) => setSeat({ ...seat, date: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5"><Label htmlFor="s-r">Room</Label><Input id="s-r" value={seat.room} onChange={(e) => setSeat({ ...seat, room: e.target.value })} /></div>
            <div className="grid gap-1.5"><Label htmlFor="s-s">Seat</Label><Input id="s-s" value={seat.seat} onChange={(e) => setSeat({ ...seat, seat: e.target.value })} /></div>
          </div>
          <div className="flex justify-between">
            {row ? <Button type="button" variant="destructive" onClick={() => { void remove("important_links", row.id); onClose(); }}><Trash2 /> Delete</Button> : <span />}
            <Button type="submit" disabled={!title.trim()}>Save seat</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CandidateCode() {
  const { important_links, add, patch } = useData();
  const row = important_links.find((l) => l.category === "candidate");
  const [draft, setDraft] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const notes = (draft ?? "").trim();
    const ok = row ? await patch("important_links", row.id, { notes }) : await add("important_links", { title: "Candidate code", url: "", category: "candidate", notes });
    if (ok) setDraft(null);
  }

  return (
    <BentoCard hero className="relative overflow-hidden">
      <Topo className="absolute inset-0 size-full" />
      <div className="relative">
        <h2 className="flex items-center gap-2 text-sm font-medium text-white/80"><IdCard className="size-4" /> Candidate code</h2>
        {draft === null ? (
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="font-mono text-2xl font-semibold break-all">{row?.notes || "Not added"}</span>
            <Button size="icon" aria-label="Edit candidate code" className="bg-white/10 bg-none" onClick={() => setDraft(row?.notes ?? "")}><Pencil /></Button>
          </div>
        ) : (
          <form onSubmit={save} className="mt-3 flex gap-2">
            <Input autoFocus aria-label="Candidate code" className="text-foreground" placeholder="abc123" value={draft} onChange={(e) => setDraft(e.target.value)} />
            <Button type="submit" className="bg-white bg-none text-forest">Save</Button>
          </form>
        )}
      </div>
    </BentoCard>
  );
}

export default function LinksPage() {
  const { important_links, patch } = useData();
  const [linkDialog, setLinkDialog] = useState<"add" | ImportantLink | null>(null);
  const [seatDialog, setSeatDialog] = useState<"add" | ImportantLink | null>(null);

  const links = important_links.filter((l) => l.category === "link").sort((a, b) => a.title.localeCompare(b.title));
  const seats = important_links
    .filter((l) => l.category === "seating")
    .map((row) => ({ row, seat: parseSeat(row.notes) }))
    .sort((a, b) => Number(b.seat.pinned) - Number(a.seat.pinned) || (a.seat.date || "9999").localeCompare(b.seat.date || "9999"));

  return (
    <>
      <PageHeader title="Links & Exam Logistics" subtitle="Everything you need on the day, one tap away.">
        <Button onClick={() => setLinkDialog("add")}><Plus /> Add link</Button>
      </PageHeader>
      <Bento className="lg:grid-cols-3">
        <div className="grid content-start gap-4">
          <CandidateCode />
        </div>
        <BentoCard className="lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">Exam seating plan and rooms</h2>
            <Button size="sm" variant="outline" onClick={() => setSeatDialog("add")}><Plus /> Add seat</Button>
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {seats.map(({ row, seat }) => (
              <li key={row.id} className="rounded-2xl border p-3">
                <div className="flex items-start gap-1">
                  <p className="min-w-0 flex-1 text-sm font-semibold break-words">{row.title}{seat.pinned && <Tag className="ml-2">Pinned</Tag>}</p>
                  <Button variant="ghost" size="icon-xs" aria-label={`${seat.pinned ? "Unpin" : "Pin"} ${row.title}`} onClick={() => void patch("important_links", row.id, { notes: JSON.stringify({ ...seat, pinned: !seat.pinned }) })}>{seat.pinned ? <PinOff /> : <Pin />}</Button>
                  <Button variant="ghost" size="icon-xs" aria-label={`Edit ${row.title}`} onClick={() => setSeatDialog(row)}><Pencil /></Button>
                </div>
                <dl className="mt-2 grid grid-cols-3 gap-2 text-xs">
                  {[["Date", seat.date ? shortDate(seat.date) : "–"], ["Room", seat.room || "–"], ["Seat", seat.seat || "–"]].map(([k, v]) => (
                    <div key={k}><dt className="text-muted-foreground">{k}</dt><dd className="text-base font-semibold break-words">{v}</dd></div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          {!seats.length && <Empty className="mt-3">Add room and seat numbers when your school publishes them.</Empty>}
        </BentoCard>
        {links.map((l) => {
          const href = safeUrl(l.url);
          return (
            <BentoCard key={l.id} className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="truncate font-semibold">{l.title}</h2>
                <p className="truncate text-xs text-muted-foreground">{l.notes || (href && new URL(href).hostname) || "No address"}</p>
              </div>
              <Button variant="ghost" size="icon-sm" aria-label={`Edit ${l.title}`} onClick={() => setLinkDialog(l)}><Pencil /></Button>
              {href && <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Open ${l.title}`} className="hero grid size-10 shrink-0 place-items-center rounded-full"><ExternalLink className="size-4" /></a>}
            </BentoCard>
          );
        })}
      </Bento>
      {linkDialog && <LinkDialog link={linkDialog === "add" ? null : linkDialog} onClose={() => setLinkDialog(null)} />}
      {seatDialog && <SeatDialog row={seatDialog === "add" ? null : seatDialog} onClose={() => setSeatDialog(null)} />}
    </>
  );
}
