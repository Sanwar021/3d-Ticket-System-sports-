import { useEffect, useRef, useState } from 'react';

const steps = [
  ['Explore the stadium', 'Drag to rotate. Scroll or pinch to zoom.'],
  ['Select a section', 'Tap a stand in the stadium or open the section list.'],
  ['Choose your seat', 'Select an available seat to see the view and ticket price.'],
  ['Add to basket', 'Add your seat, then open the basket to review your tickets.'],
  ['Review your booking', 'Check the event, seats and total in the basket before checking out.'],
];

export function BookingGuide() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const open = () => { setStep(0); dialog.current?.showModal(); };
  useEffect(() => {
    if (!localStorage.getItem('northlight-guide-seen')) dialog.current?.showModal();
  }, []);
  const remember = () => localStorage.setItem('northlight-guide-seen', '1');

  return <>
    <button className="guide-trigger glass-button" onClick={open}>Stadium guide</button>
    <dialog ref={dialog} className="guide-dialog glass-panel" aria-labelledby="guide-title"
      onClose={remember} onKeyDown={(event) => { if (event.key === 'Escape') event.stopPropagation(); }}>
      <div className="flex justify-between items-center gap-4">
        <p className="text-xs text-[#d1b991]">Stadium guide · {step + 1} / {steps.length}</p>
        <button className="glass-button rounded-lg px-3 py-2" onClick={() => dialog.current?.close()}>Close</button>
      </div>
      <h2 id="guide-title" className="mt-5 font-serif text-3xl">{steps[step][0]}</h2>
      <p className="mt-2 text-sm text-white/75" aria-live="polite">{steps[step][1]}</p>
      <div className="mt-6 flex flex-wrap justify-between gap-2 text-sm">
        <button className="glass-button rounded-lg px-3 py-2" onClick={() => dialog.current?.close()}>Skip</button>
        <button className="glass-button rounded-lg px-3 py-2 disabled:opacity-40" disabled={!step} onClick={() => setStep(step - 1)}>Previous</button>
        <button className="amber-cta rounded-lg px-4 py-2" onClick={() => {
          if (step === steps.length - 1) dialog.current?.close();
          else setStep(step + 1);
        }}>{step === steps.length - 1 ? 'Finish' : 'Next'}</button>
      </div>
    </dialog>
  </>;
}
