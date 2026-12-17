import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { ErrorSummary, Field, Input, Select, Textarea, fieldA11y } from '@/components/ui/form';
import type { NewMedication } from '@/services/health-record-service';

const FREQUENCIES = ['1 vez ao dia', '2 vezes ao dia', '3 vezes ao dia', 'A cada 8 horas', 'Quando necessário'] as const;

const schema = z
  .object({
    name: z.string().trim().min(2, 'Informe o nome do medicamento.').max(80, 'Use no máximo 80 caracteres.'),
    dosage: z.string().trim().min(1, 'Informe a dosagem, por exemplo “50 mg” ou “1 comprimido”.'),
    frequency: z.enum(FREQUENCIES, { message: 'Escolha a frequência.' }),
    startDate: z.string().min(1, 'Informe a data de início.'),
    endDate: z.string().optional(),
    notes: z.string().max(200, 'Use no máximo 200 caracteres.').optional(),
  })
  .refine((d) => !d.endDate || d.endDate >= d.startDate, { path: ['endDate'], message: 'O término não pode ser antes do início.' });

type Values = z.infer<typeof schema>;

const LABELS: Record<keyof Values, string> = {
  name: 'med-name', dosage: 'med-dosage', frequency: 'med-frequency', startDate: 'med-start', endDate: 'med-end', notes: 'med-notes',
};

export function MedicationForm({ onSubmit, onCancel }: { onSubmit: (v: NewMedication) => Promise<void>; onCancel: () => void }) {
  const [attempt, setAttempt] = useState(0);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { frequency: '1 vez ao dia', startDate: new Date().toISOString().slice(0, 10) },
  });

  const summary = (Object.keys(LABELS) as (keyof Values)[])
    .filter((k) => errors[k])
    .map((k) => ({ id: LABELS[k], message: errors[k]!.message ?? '' }));

  return (
    <form
      noValidate
      onSubmit={handleSubmit(
        (v) => onSubmit({ ...v, endDate: v.endDate || undefined, notes: v.notes || undefined }),
        () => setAttempt((a) => a + 1),
      )}
      className="flex flex-col gap-4"
    >
      <ErrorSummary errors={summary} focusKey={attempt} />
      <Field id={LABELS.name} label="Nome do medicamento" error={errors.name?.message}>
        <Input {...register('name')} {...fieldA11y(LABELS.name, errors.name?.message)} placeholder="Ex.: Losartana 50 mg" autoComplete="off" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={LABELS.dosage} label="Dosagem" error={errors.dosage?.message}>
          <Input {...register('dosage')} {...fieldA11y(LABELS.dosage, errors.dosage?.message)} placeholder="Ex.: 1 comprimido" />
        </Field>
        <Field id={LABELS.frequency} label="Frequência" error={errors.frequency?.message}>
          <Select {...register('frequency')} {...fieldA11y(LABELS.frequency, errors.frequency?.message)}>
            {FREQUENCIES.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </Select>
        </Field>
        <Field id={LABELS.startDate} label="Data de início" error={errors.startDate?.message}>
          <Input type="date" {...register('startDate')} {...fieldA11y(LABELS.startDate, errors.startDate?.message)} />
        </Field>
        <Field id={LABELS.endDate} label="Data de término" optional error={errors.endDate?.message}>
          <Input type="date" {...register('endDate')} {...fieldA11y(LABELS.endDate, errors.endDate?.message)} />
        </Field>
      </div>
      <Field id={LABELS.notes} label="Observação" optional hint="Ex.: tomar após o café." error={errors.notes?.message}>
        <Textarea rows={2} {...register('notes')} {...fieldA11y(LABELS.notes, errors.notes?.message, true)} />
      </Field>
      <div className="flex flex-wrap justify-end gap-3 pt-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" loading={isSubmitting}>
          Salvar medicamento
        </Button>
      </div>
    </form>
  );
}
