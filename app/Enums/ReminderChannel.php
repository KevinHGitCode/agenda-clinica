<?php

namespace App\Enums;

enum ReminderChannel: string
{
    case Email = 'email';
    case Whatsapp = 'whatsapp';
}
