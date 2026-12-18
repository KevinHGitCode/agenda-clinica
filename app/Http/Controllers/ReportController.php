<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Models\Doctor;
use App\Models\Site;
use App\Support\Report;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

/** Recepción solo saca el listado de citas; el resto es del administrador. */
class ReportController extends Controller
{
    private const PER_PAGE = 12;

    // shortcut: dompdf gasta unos 350 KB de memoria por fila; para PDF más largos habría que generarlos en cola.
    private const PDF_ROWS = 700;

    public function index(Request $request): Response|HttpResponse
    {
        $input = $request->validate([
            'type' => ['nullable', Rule::in(Report::TYPES)],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d'],
            'doctor' => ['nullable', 'integer'],
            'site' => ['nullable', 'integer'],
            'format' => ['nullable', Rule::in(['csv', 'pdf'])],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $type = $input['type'] ?? 'appointments';
        $isAdmin = $request->user()->role === Role::Admin;
        abort_unless($isAdmin || $type === 'appointments', 403);

        // Por defecto, el mes en curso.
        $zone = config('app.clinic_timezone');
        $now = CarbonImmutable::now($zone);
        $from = CarbonImmutable::parse($input['from'] ?? $now->startOfMonth()->toDateString(), $zone);
        $to = CarbonImmutable::parse($input['to'] ?? $now->endOfMonth()->toDateString(), $zone);

        if ($to < $from || $from->diffInDays($to) > 366) {
            throw ValidationException::withMessages(['to' => 'El rango va de un día a un año.']);
        }

        $doctor = isset($input['doctor']) ? (int) $input['doctor'] : null;
        $site = isset($input['site']) ? (int) $input['site'] : null;
        $report = (new Report($from, $to, $doctor, $site))->build($type);
        $period = $from->format('d/m/Y').' – '.$to->format('d/m/Y');
        $filename = "$type-{$from->toDateString()}-{$to->toDateString()}";
        // La pantalla va por páginas; las descargas llevan todo.
        $total = count($report['rows']);
        $pages = max(1, (int) ceil($total / self::PER_PAGE));
        $page = min((int) ($input['page'] ?? 1), $pages);

        return match ($input['format'] ?? null) {
            'csv' => $this->csv($report['columns'], $report['rows'], "$filename.csv"),
            'pdf' => $this->pdf($report, $period, "$filename.pdf"),
            default => Inertia::render('reports/index', [
                'filters' => ['type' => $type, 'from' => $from->toDateString(), 'to' => $to->toDateString(), 'doctor' => $doctor, 'site' => $site],
                'report' => [...$report, 'rows' => array_slice($report['rows'], ($page - 1) * self::PER_PAGE, self::PER_PAGE), 'total' => $total, 'page' => $page, 'pages' => $pages],
                'types' => $isAdmin ? Report::TYPES : ['appointments'],
                'doctors' => Doctor::with('user')->get()->sortBy('user.name')->values()
                    ->map(fn (Doctor $d) => ['id' => $d->getKey(), 'name' => $d->user->name]),
                'sites' => Site::orderBy('name')->get(['id', 'name']),
            ]),
        };
    }

    /** @param array{title: string, columns: list<string>, rows: list<list<string|int>>, stats: list<array{label: string, value: string}>} $report */
    private function pdf(array $report, string $period, string $filename): HttpResponse
    {
        // Los 128 MB por defecto no alcanzan para unos cientos de filas.
        ini_set('memory_limit', '384M');

        // Con el subconjunto de la fuente el archivo pasa de unos 850 KB a menos de 100 KB.
        // La carpeta temporal va en storage: en el servidor local de PHP la del sistema puede no existir.
        return Pdf::setOption(['isFontSubsettingEnabled' => true, 'tempDir' => storage_path('framework/cache')])
            ->loadView('reports.pdf', ['report' => $report, 'period' => $period, 'rows' => array_slice($report['rows'], 0, self::PDF_ROWS)])
            ->setPaper('a4', 'landscape')
            ->download($filename);
    }

    /**
     * @param  list<string>  $columns
     * @param  list<list<string|int>>  $rows
     */
    private function csv(array $columns, array $rows, string $filename): HttpResponse
    {
        return response()->streamDownload(function () use ($columns, $rows) {
            $out = fopen('php://output', 'w');

            if ($out === false) {
                return;
            }

            // BOM y punto y coma: así Excel en español abre tildes y columnas bien.
            fwrite($out, "\u{FEFF}");

            foreach ([$columns, ...$rows] as $row) {
                // Un texto que empiece por = + - @ Excel lo ejecutaría como fórmula.
                $safe = array_map(fn (string|int $v) => is_string($v) && preg_match('/^[=+\-@\t\r]/', $v) ? "'$v" : $v, $row);
                fputcsv($out, $safe, ';', '"', '');
            }

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }
}
