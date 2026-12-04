import { render, screen } from '@testing-library/react';
import AvatarView, { VehicleShape } from '../../src/student/AvatarView';
import { DEFAULT_AVATAR } from '../../src/motivation/avatar';

test('el avatar cambia de fase con el nivel', () => {
  const { rerender } = render(<AvatarView config={null} level={1} />);
  expect(screen.getByRole('img')).toHaveAccessibleName(/^Avatar: peatón, /);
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
