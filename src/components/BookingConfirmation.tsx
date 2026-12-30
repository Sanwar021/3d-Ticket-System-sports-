import { useEffect, useRef } from 'react';
import { ArrowUpRight, Printer, X } from 'lucide-react';
import { useBookingStore } from '../store/useBookingStore';
import { getDisplayStandName, getVenueShortName } from '../utils/stadiumLabels';

export function BookingConfirmation() {
  const dialog = useRef<HTMLDialogElement>(null);
  const open = useBookingStore((s) => s.confirmationOpen);
  const confirmation = useBookingStore((s) => s.lastConfirmation);
  const setOpen = useBookingStore((s) => s.setConfirmationOpen);

  useEffect(() => {
    const element = dialog.current;
    if (open && confirmation && !element?.open) element?.showModal();
    if (!open && element?.open) element.close();
  }, [open, confirmation]);

  if (!confirmation) return null;
  const fixtures = [...new Set(confirmation.items.map((item) => item.eventId))];

  return (
    <dialog ref={dialog} className="match-confirmation" aria-labelledby="confirmation-title"
      onClose={() => setOpen(false)}
      onKeyDown={(event) => { if (event.key === 'Escape') event.stopPropagation(); }}>
      <header className="match-pass-header">
        <p className="sport-eyebrow">Northlight Ticketing</p>
        <button type="button" className="sport-close no-print" aria-label="Close confirmation" onClick={() => setOpen(false)}>
          <X size={20} />
        </button>
        <h2 id="confirmation-title">YOU’RE IN.</h2>
        <div className="match-pass-meta">
          <span>Demo booking confirmed</span>
          <strong>{confirmation.reference}</strong>
        </div>
      </header>
      <div className="match-pass-body">
        {fixtures.map((eventId) => {
          const tickets = confirmation.items.filter((item) => item.eventId === eventId);
          const fixture = tickets[0];
          return (
            <article className="match-pass" key={eventId}>
              <div className="sport-eyebrow">{fixture.sport} / {fixture.competition}</div>
              <h3>{fixture.matchTitle}</h3>
              <p>{fixture.matchDate} · {fixture.matchTime}<br />{getVenueShortName(fixture.sport)}</p>
              <ul className="match-pass-seats">
                {tickets.map((ticket) => (
                  <li key={ticket.ticketId}>
                    <div><strong>{getDisplayStandName(ticket.stand, ticket.sport)} · {ticket.sectionNumber}</strong>
                      <small>{ticket.category.replaceAll('-', ' ')}</small></div>
                    <div><strong>Row {ticket.rowLabel} / Seat {ticket.seatNumber}</strong>
                      <small>${ticket.price.toFixed(2)}</small></div>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
        <dl className="match-pass-total">
          <div><dt>Ticket subtotal</dt><dd>${confirmation.subtotal.toFixed(2)}</dd></div>
          <div><dt>Service and facility fees</dt><dd>${(confirmation.serviceFee + confirmation.facilityFee).toFixed(2)}</dd></div>
          <div><dt>Demo total</dt><dd>${confirmation.total.toFixed(2)}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-neutral-600">Sample match pass. No payment was collected. Invalid for venue entry.</p>
      </div>
      <footer className="match-pass-actions no-print">
        <button type="button" className="sport-action" onClick={() => window.print()}><Printer size={16} /> Print or save PDF</button>
        <button type="button" className="sport-action sport-action-dark" onClick={() => setOpen(false)}>Back to stadium <ArrowUpRight size={16} /></button>
      </footer>
    </dialog>
  );
}
