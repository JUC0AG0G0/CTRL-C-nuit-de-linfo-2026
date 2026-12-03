import { describe, expect, it, vi } from 'vitest';
import { DataSource } from 'typeorm';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('répond ok quand la base répond', async () => {
    const query = vi.fn().mockResolvedValue([{ '?column?': 1 }]);
    const controller = new HealthController({ query } as unknown as DataSource);

    await expect(controller.check()).resolves.toEqual({ status: 'ok', db: 'up' });
    expect(query).toHaveBeenCalledWith('SELECT 1');
  });

  it("propage l'erreur quand la base est injoignable", async () => {
    const query = vi.fn().mockRejectedValue(new Error('connexion refusée'));
    const controller = new HealthController({ query } as unknown as DataSource);

    await expect(controller.check()).rejects.toThrow('connexion refusée');
  });
});
