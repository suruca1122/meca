import { render, screen } from '@testing-library/react';
import AvatarView, { VehicleShape } from '../../src/student/AvatarView';
import { DEFAULT_AVATAR } from '../../src/motivation/avatar';

test('el avatar cambia de fase con el nivel', () => {
  const { rerender } = render(<AvatarView config={null} level={1} />);
  expect(screen.getByRole('img')).toHaveAccessibleName(/^Avatar: a pie, /);
  rerender(<AvatarView config={null} level={5} />);
  expect(screen.getByRole('img')).toHaveAccessibleName(/^Avatar: utilitario, /);
  rerender(<AvatarView config={null} level={12} />);
  expect(screen.getByRole('img')).toHaveAccessibleName(/^Avatar: fórmula uno, /);
});

test('el peatón lleva gorra y no visera; con coche, casco con visera', () => {
  const { container, rerender } = render(<AvatarView config={null} level={2} />);
  expect(container.querySelector('.head-cap')).not.toBeNull();
  expect(container.querySelector('.head-visor')).toBeNull();
  rerender(<AvatarView config={null} level={6} />);
  expect(container.querySelector('.head-cap')).toBeNull();
  expect(container.querySelector('.head-visor')).not.toBeNull();
});

test('una mejora solo se dibuja en su fase', () => {
  const cfg = { ...DEFAULT_AVATAR, upgrade: 'u-halo' };
  const { container, rerender } = render(<svg><VehicleShape config={cfg} level={6} /></svg>);
  expect(container.querySelector('.upgrade-halo')).toBeNull();
  rerender(<svg><VehicleShape config={cfg} level={15} /></svg>);
  expect(container.querySelector('.upgrade-halo')).not.toBeNull();
});

test('el dorsal enseña el nivel', () => {
  const { container } = render(<svg><VehicleShape config={{ ...DEFAULT_AVATAR, upgrade: 'u-dorsal' }} level={9} /></svg>);
  expect(container.querySelector('.upgrade-dorsal')).toHaveTextContent('9');
});

test('el color de piel se aplica a la cara y a las manos', () => {
  const { container } = render(<AvatarView config={{ ...DEFAULT_AVATAR, skin: 'k-oscura' }} level={1} />);
  const skin = [...container.querySelectorAll('.avatar-skin')];
  expect(skin.length).toBeGreaterThan(2);
  expect(skin.every((el) => el.getAttribute('fill') === '#6B4226')).toBe(true);
  expect(screen.getByRole('img')).toHaveAccessibleName(/piel oscura/);
});

test('chica con melena; con casco, coleta por detrás; chico y sin indicar sin melena', () => {
  const { container, rerender } = render(<AvatarView config={{ ...DEFAULT_AVATAR, body: 'b-chica' }} level={1} />);
  expect(container.querySelector('.hair-long')).not.toBeNull();
  expect(screen.getByRole('img')).toHaveAccessibleName(/chica/);
  rerender(<AvatarView config={{ ...DEFAULT_AVATAR, body: 'b-chica' }} level={6} />);
  expect(container.querySelector('.hair-ponytail')).not.toBeNull();
  rerender(<AvatarView config={{ ...DEFAULT_AVATAR, body: 'b-chico' }} level={1} />);
  expect(container.querySelector('.hair-long')).toBeNull();
  expect(container.querySelector('.hair-short')).not.toBeNull();
  rerender(<AvatarView config={null} level={1} />);
  expect(container.querySelector('.hair-long')).toBeNull();
  expect(screen.getByRole('img')).not.toHaveAccessibleName(/sin indicar/);
});

test('el peatón de lado también lleva la piel y la coleta', () => {
  const { container } = render(<svg><VehicleShape config={{ ...DEFAULT_AVATAR, body: 'b-chica', skin: 'k-media' }} level={1} /></svg>);
  expect(container.querySelector('.hair-ponytail')).not.toBeNull();
  expect(container.querySelector('.avatar-skin')).toHaveAttribute('fill', '#D29A6B');
});
