import type { SectionDefinition, Sport, StandName } from '../types/stadium';

/**
 * Returns the authentic venue name for the selected sport.
 */
export function getVenueName(sport: Sport): string {
  return sport === 'cricket' ? 'Lord’s Cricket Ground' : 'Northlight Park';
}

export function getVenueShortName(sport: Sport): string {
  return getVenueName(sport);
}

export function getVenueLocation(sport: Sport): string {
  return sport === 'cricket' ? 'St John’s Wood · London' : 'Harborview • Arena District';
}

/**
 * Maps the demo seating model's cardinal sections onto Lord's stand groups.
 */
export function getDisplayStandName(stand: StandName, sport: Sport): string {
  if (sport === 'football') return stand;
  switch (stand) {
    case 'West Stand':
      return 'Warner / Grand Stand';
    case 'East Stand':
      return 'Tavern / Mound Stand';
    case 'North Stand':
      return 'Compton / Edrich';
    case 'South Stand':
      return 'Pavilion End';
    default:
      return stand;
  }
}

export function getDisplaySectionName(section: SectionDefinition, sport: Sport): string {
  if (sport === 'football') return section.name;
  if (section.tier === 'Club VIP') {
    return `${getDisplayStandName(section.stand, sport)} Hospitality`;
  }
  return `${getDisplayStandName(section.stand, sport)} · ${section.tier}`;
}
