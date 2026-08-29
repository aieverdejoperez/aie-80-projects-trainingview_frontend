'use client';

import { Button, Card, Heading, Input, Label, Text } from '@/shared/ui';
import { useEffect, useState } from 'react';
import {
  type AgentConfigData,
  useAgentConfigMutation,
  useAgentConfigQuery,
  useKillSwitchMutation,
  useKillSwitchQuery,
} from '../api/queries/use-siku-admin';

export function SikuAdminConfig() {
  const { data: configData, isLoading: isLoadingConfig } = useAgentConfigQuery();
  const { data: killSwitchData, isLoading: isLoadingKillSwitch } = useKillSwitchQuery();

  const configMutation = useAgentConfigMutation();
  const killSwitchMutation = useKillSwitchMutation();

  const [form, setForm] = useState<AgentConfigData>({
    llm_primary: { model: '', provider: 'nvidia' },
    llm_fallback_1: null,
    llm_fallback_2: null,
    llm_fallback_3: null,
    priority: 'quality',
    max_tokens_per_agent: 2000,
  });

  const [killSwitch, setKillSwitch] = useState(false);
  const [reason, setReason] = useState('Admin manual update');

  useEffect(() => {
    if (configData?.config) {
      setForm({
        llm_primary: configData.config.llm_primary || {
          model: '',
          provider: 'nvidia',
        },
        llm_fallback_1: configData.config.llm_fallback_1 || null,
        llm_fallback_2: configData.config.llm_fallback_2 || null,
        llm_fallback_3: configData.config.llm_fallback_3 || null,
        priority: configData.config.priority || 'quality',
        max_tokens_per_agent: configData.config.max_tokens_per_agent || 2000,
      });
    }
  }, [configData]);

  useEffect(() => {
    if (killSwitchData !== undefined) {
      setKillSwitch(killSwitchData.kill_switch);
    }
  }, [killSwitchData]);

  if (isLoadingConfig || isLoadingKillSwitch) {
    return <Text>Cargando configuración...</Text>;
  }

  const handleSaveConfig = () => {
    configMutation.mutate({
      ...form,
      llm_fallback_1: form.llm_fallback_1 || null,
      llm_fallback_2: form.llm_fallback_2 || null,
      llm_fallback_3: form.llm_fallback_3 || null,
      reason,
    });
  };

  const handleToggleKillSwitch = () => {
    const newValue = !killSwitch;
    setKillSwitch(newValue);
    killSwitchMutation.mutate({
      kill_switch: newValue,
      reason,
    });
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
        padding: '24px',
        maxWidth: '800px',
        margin: '0 auto',
      }}
    >
      <Heading level={3}>Configuración de SIKU AI</Heading>

      <Card
        style={{
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          backgroundColor: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <Heading level={5} style={{ color: 'var(--color-danger)' }}>
              Kill Switch
            </Heading>
            <Text size="sm" tone="muted">
              Desactiva temporalmente el servicio SIKU.
            </Text>
          </div>
          <Button
            eventId="siku.admin.kill_switch"
            onClick={handleToggleKillSwitch}
            style={{
              backgroundColor: killSwitch ? 'var(--color-danger)' : 'var(--color-surface-elevated)',
              color: killSwitch ? 'white' : 'var(--color-text-strong)',
            }}
            disabled={killSwitchMutation.isPending}
          >
            {killSwitchMutation.isPending
              ? 'Cambiando...'
              : killSwitch
                ? 'Servicio Apagado'
                : 'Servicio Activo'}
          </Button>
        </div>
      </Card>

      <Card
        style={{
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        <Heading level={5}>Fallback Chain</Heading>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Card
            style={{
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <Label>Primary LLM</Label>
            <Input
              value={form.llm_primary.model}
              onChange={(e) =>
                setForm({
                  ...form,
                  llm_primary: { model: e.target.value, provider: 'nvidia' },
                })
              }
              placeholder="ej: gpt-4o"
            />
          </Card>
          <Card
            style={{
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <Label>Fallback 1</Label>
            <Input
              value={form.llm_fallback_1?.model || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  llm_fallback_1: { model: e.target.value, provider: 'nvidia' },
                })
              }
              placeholder="ej: claude-3-opus"
            />
          </Card>
          <Card
            style={{
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <Label>Fallback 2</Label>
            <Input
              value={form.llm_fallback_2?.model || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  llm_fallback_2: { model: e.target.value, provider: 'nvidia' },
                })
              }
              placeholder="ej: llama-3"
            />
          </Card>
          <Card
            style={{
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <Label>Fallback 3</Label>
            <Input
              value={form.llm_fallback_3?.model || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  llm_fallback_3: { model: e.target.value, provider: 'nvidia' },
                })
              }
              placeholder="ej: mixtral"
            />
          </Card>
        </div>

        <Heading level={5}>Priority</Heading>
        <div style={{ display: 'flex', gap: '16px' }}>
          {['quality', 'balanced', 'cost'].map((p) => (
            <label
              key={p}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer',
              }}
            >
              <input
                type="radio"
                name="priority"
                value={p}
                checked={form.priority === p}
                onChange={() => setForm({ ...form, priority: p })}
              />
              <Text style={{ textTransform: 'capitalize' }}>{p}</Text>
            </label>
          ))}
        </div>

        <Heading level={5}>Limits</Heading>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <Label>Max tokens per agent</Label>
          <Input
            type="number"
            value={form.max_tokens_per_agent}
            onChange={(e) =>
              setForm({
                ...form,
                max_tokens_per_agent: Number.parseInt(e.target.value, 10) || 0,
              })
            }
          />
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            marginTop: '16px',
          }}
        >
          <Label>Motivo de la actualización</Label>
          <Input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Razón del cambio"
          />
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            marginTop: '8px',
          }}
        >
          <Button
            eventId="siku.admin.save_config"
            onClick={handleSaveConfig}
            disabled={configMutation.isPending}
          >
            {configMutation.isPending ? 'Guardando...' : 'Guardar Configuración'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
