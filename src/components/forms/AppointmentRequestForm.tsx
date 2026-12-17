import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { ChoiceGroup, ErrorSummary, Field, Select, Textarea, fieldA11y } from '@/components/ui/form';
import { MUNICIPALITIES, mockHealthUnits } from '@/data/mock-health-units';
import type { AppointmentRequestInput } from '@/services/appointment-service';

const SERVICES = ['Psicologia', 'Psiquiatria', 'Clínico geral', 'Enfermagem', 'Odontologia'] as const;
const CONTACTS = ['Telefone', 'WhatsApp', 'E-mail'] as const;

const schema = z.object({
  municipality: z.enum(MUNICIPALITIES, { message: 'Escolha o município.' }),
  service: z.enum(SERVICES, { message: 'Escolha o tipo de serviço.' }),
  unitId: z.string(),
  description: z.string().max(400, 'Use no máximo 400 caracteres.').optional(),
  contactPreference: z.enum(CONTACTS),
});
type Values = z.infer<typeof schema>;
const IDS = { municipality: 'req-mun', service: 'req-service', unitId: 'req-unit', description: 'req-desc', contactPreference: 'req-contact' } as const;

export function AppointmentRequestForm({ onSubmit }: { onSubmit: (v: AppointmentRequestInput) => Promise<void> }) {
  const [attempt, setAttempt] = useState(0);
  const { register, control, handleSubmit, reset, setValue, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { municipality: 'Recife', service: 'Psicologia', unitId: '', contactPreference: 'Telefone' },
  });
  const municipality = useWatch({ control, name: 'municipality' });
  const description = useWatch({ control, name: 'description' }) ?? '';
  const units = mockHealthUnits.filter((u) => u.municipality === municipality && u.id !== 'unit-lab-central');
  const summary = (Object.keys(IDS) as (keyof Values)[]).filter((k) => errors[k]).map((k) => ({ id: IDS[k], message: errors[k]!.message ?? '' }));

  return (
    <form
      noValidate
      aria-labelledby="req-title"
      onSubmit={handleSubmit(async (v) => {
        await onSubmit({ ...v, description: v.description || undefined });
        reset();
      }, () => setAttempt((a) => a + 1))}
      className="flex flex-col gap-4"
    >
      <ErrorSummary errors={summary} focusKey={attempt} />
      <Field id={IDS.municipality} label="Município" error={errors.municipality?.message}>
        <Select
          {...register('municipality', { onChange: () => setValue('unitId', '') })}
          {...fieldA11y(IDS.municipality, errors.municipality?.message)}
        >
          {MUNICIPALITIES.map((m) => <option key={m}>{m}</option>)}
        </Select>
      </Field>
      <Field id={IDS.service} label="Tipo de serviço" error={errors.service?.message}>
        <Select {...register('service')} {...fieldA11y(IDS.service, errors.service?.message)}>
          {SERVICES.map((s) => <option key={s}>{s}</option>)}
        </Select>
      </Field>
      <Field id={IDS.unitId} label="Unidade preferencial" error={errors.unitId?.message}>
        <Select {...register('unitId')} {...fieldA11y(IDS.unitId, errors.unitId?.message)}>
          <option value="">Sem preferência</option>
          {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </Select>
      </Field>
      <Field
        id={IDS.description}
        label="Descrição"
        optional
        hint={`Compartilhe só o que achar necessário. Não é preciso detalhar sintomas. ${description.length}/400`}
        error={errors.description?.message}
      >
        <Textarea rows={3} placeholder="Conte, se quiser, o que motivou o pedido." {...register('description')} {...fieldA11y(IDS.description, errors.description?.message, true)} />
      </Field>
      <fieldset className="flex flex-col gap-2" id={IDS.contactPreference}>
        <legend className="mb-2 text-[15px] font-bold">Preferência de contato</legend>
        <Controller
          control={control}
          name="contactPreference"
          render={({ field }) => <ChoiceGroup label="Preferência de contato" options={CONTACTS} value={field.value} onChange={field.onChange} />}
        />
      </fieldset>
      <p className="text-[13px] leading-relaxed text-muted">
        Usaremos o contato escolhido só para falar sobre esta solicitação.{' '}
        <Link to="/privacidade" className="font-bold text-brand-strong underline">Saiba como tratamos seus dados</Link>.
      </p>
      <Button type="submit" size="lg" loading={isSubmitting}>Enviar solicitação</Button>
    </form>
  );
}
