import { Form } from '@inertiajs/react';
import PatientController from '@/actions/App/Http/Controllers/PatientController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

export type Patient = {
    id: number;
    document_type: string;
    document_number: string;
    first_name: string;
    last_name: string;
    birth_date: string | null;
    age: number | null;
    phone: string | null;
    email: string | null;
};

const documentTypes = {
    CC: 'Cédula de ciudadanía',
    TI: 'Tarjeta de identidad',
    CE: 'Cédula de extranjería',
    RC: 'Registro civil',
    PA: 'Pasaporte',
};

const fields = [
    { name: 'first_name', label: 'Nombres', type: 'text', required: true },
    { name: 'last_name', label: 'Apellidos', type: 'text', required: true },
    {
        name: 'birth_date',
        label: 'Fecha de nacimiento',
        type: 'date',
        required: false,
    },
    { name: 'phone', label: 'Teléfono', type: 'tel', required: false },
    { name: 'email', label: 'Correo', type: 'email', required: false },
] as const;

/** patient: undefined = cerrado, null = paciente nuevo */
export function PatientDialog({
    patient,
    onClose,
}: {
    patient: Patient | null | undefined;
    onClose: () => void;
}) {
    return (
        <Dialog
            open={patient !== undefined}
            onOpenChange={(open) => !open && onClose()}
        >
            <DialogContent className="max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {patient ? 'Editar paciente' : 'Nuevo paciente'}
                    </DialogTitle>
                    <DialogDescription>
                        El documento no puede repetirse.
                    </DialogDescription>
                </DialogHeader>

                <Form
                    {...(patient
                        ? PatientController.update.form(patient.id)
                        : PatientController.store.form())}
                    onSuccess={onClose}
                    className="grid gap-4 sm:grid-cols-2"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid content-start gap-2">
                                <Label htmlFor="document_type">Tipo</Label>
                                <Select
                                    name="document_type"
                                    defaultValue={
                                        patient?.document_type ?? 'CC'
                                    }
                                >
                                    <SelectTrigger
                                        id="document_type"
                                        className="w-full"
                                    >
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {Object.entries(documentTypes).map(
                                            ([value, label]) => (
                                                <SelectItem
                                                    key={value}
                                                    value={value}
                                                >
                                                    {label}
                                                </SelectItem>
                                            ),
                                        )}
                                    </SelectContent>
                                </Select>
                                <InputError message={errors.document_type} />
                            </div>
                            <div className="grid content-start gap-2">
                                <Label htmlFor="document_number">Número</Label>
                                <Input
                                    id="document_number"
                                    name="document_number"
                                    defaultValue={patient?.document_number}
                                    required
                                />
                                <InputError message={errors.document_number} />
                            </div>
                            {fields.map((field) => (
                                <div
                                    key={field.name}
                                    className="grid content-start gap-2"
                                >
                                    <Label htmlFor={field.name}>
                                        {field.label}
                                    </Label>
                                    <Input
                                        id={field.name}
                                        name={field.name}
                                        type={field.type}
                                        defaultValue={
                                            patient?.[field.name] ?? ''
                                        }
                                        required={field.required}
                                    />
                                    <InputError message={errors[field.name]} />
                                </div>
                            ))}
                            <DialogFooter className="sm:col-span-2">
                                <Button disabled={processing}>Guardar</Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
