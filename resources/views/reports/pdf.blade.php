<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <title>{{ $report['title'] }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 9px; color: #1f2529; }
        h1 { color: #0f766e; font-size: 18px; margin: 0; }
        p { margin: 4px 0 10px; color: #5b6670; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border-bottom: 1px solid #e1e5e8; padding: 4px; text-align: left; }
        th { background: #0d5c56; color: #fff; }
        .stats td { border: 1px solid #e1e5e8; font-size: 11px; }
        .stats { margin-bottom: 12px; }
    </style>
</head>
<body>
    <h1><img src="{{ public_path('images/logo.png') }}" alt="" style="height: 20px; vertical-align: middle;"> {{ config('app.name') }} · {{ $report['title'] }}</h1>
    <p>Del {{ $period }} · Generado el {{ now(config('app.clinic_timezone'))->format('d/m/Y H:i') }}</p>

    <table class="stats">
        <tr>
            @foreach ($report['stats'] as $stat)
                <td><strong>{{ $stat['value'] }}</strong><br>{{ $stat['label'] }}</td>
            @endforeach
        </tr>
    </table>

    <table>
        <thead>
            <tr>
                @foreach ($report['columns'] as $column)
                    <th>{{ $column }}</th>
                @endforeach
            </tr>
        </thead>
        <tbody>
            @foreach ($rows as $row)
                <tr>
                    @foreach ($row as $value)
                        <td>{{ $value }}</td>
                    @endforeach
                </tr>
            @endforeach
        </tbody>
    </table>

    @if (count($report['rows']) > count($rows))
        <p>Se muestran {{ count($rows) }} de {{ count($report['rows']) }} filas. El CSV las trae todas.</p>
    @endif
</body>
</html>
