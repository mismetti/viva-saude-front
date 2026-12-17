import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { ErrorSummary, Field, Input, Select, fieldA11y } from '@/components/ui/form';
import { DOSE_OPTIONS, VACCINE_OPTIONS } from '@/data/mock-vaccinations';
import type { NewVaccination } from '@/services/health-record-service';

const today = () => new Date().toISOString().slice(0, 10);

const schema = z.object({
  vaccine: z.string().min(1, 'Escolha a vacina.'),
  dose: z.string().min(1, 'Escolha a dose.'),
  date: z.string().min(1, 'Informe a data de aplicação.').refine((d) => d <= today(), 'A data não pode estar no futuro.'),
  unitName: z.string().trim().min(3, 'Informe onde a vacina foi aplicada.'),
});
type Values = z.infer<typeof schema>;
const IDS: Record<keyof Values, string> = { vaccine: 'vac-name', dose: 'vac-dose', date: 'vac-date', unitName: 'vac-unit' };

export function VaccinationForm({ initialVaccine, onSubmit, onCancel }: { initialVaccine?: string; onSubmit: (v: NewVaccination) => Promise<void>; onCancel: () => void }) {
  const [attempt, setAttempt] = useState(0);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { vaccine: initialVaccine ?? VACCINE_OPTIONS[0], dose: DOSE_OPTIONS[0] },
  });
  const summary = (Object.keys(IDS) as (keyof Values)[]).filter((k) => errors[k]).map((k) => ({ id: IDS[k], message: errors[k]!.message ?? '' }));

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit, () => setAttempt((a) => a + 1))} className="flex flex-col gap-4">
      <ErrorSummary errors={summary} focusKey={attempt} />
      <Field id={IDS.vaccine} label="Vacina" error={errors.vaccine?.message}>
        <Select {...register('vaccine')} {...fieldA11y(IDS.vaccine, errors.vaccine?.message)}>
          {VACCINE_OPTIONS.map((v) => <option key={v}>{v}</option>)}
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={IDS.dose} label="Dose" error={errors.dose?.message}>
          <Select {...register('dose')} {...fieldA11y(IDS.dose, errors.dose?.message)}>
            {DOSE_OPTIONS.map((v) => <option key={v}>{v}</option>)}
          </Select>
        </Field>
        <Field id={IDS.date} label="Data de aplicação" error={errors.date?.message}>
          <Input type="date" max={today()} {...register('date')} {...fieldA11y(IDS.date, errors.date?.message)} />
        </Field>
      </div>
      <Field id={IDS.unitName} label="Unidade de saúde" error={errors.unitName?.message}>
        <Input {...register('unitName')} {...fieldA11y(IDS.unitName, errors.unitName?.message)} placeholder="Ex.: UBS Vila Nova" />
      </Field>
      <div className="flex flex-wrap justify-end gap-3 pt-2">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button type="submit" loading={isSubmitting}>Salvar registro</Button>
      </div>
    </form>
  );
}
