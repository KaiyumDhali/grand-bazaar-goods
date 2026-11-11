<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Coupon extends Model
{
    use HasFactory;

    public const TYPE_PERCENT = 'percent';

    public const TYPE_FIXED = 'fixed';

    public const TYPE_FREESHIP = 'freeship';

    public const TYPES = [self::TYPE_PERCENT, self::TYPE_FIXED, self::TYPE_FREESHIP];

    protected $fillable = [
        'code',
        'label',
        'type',
        'value',
        'min_subtotal',
        'max_uses',
        'used_count',
        'starts_at',
        'expires_at',
        'is_active',
        'is_public',
    ];

    protected function casts(): array
    {
        return [
            'value' => 'float',
            'min_subtotal' => 'float',
            'max_uses' => 'integer',
            'used_count' => 'integer',
            'starts_at' => 'datetime',
            'expires_at' => 'datetime',
            'is_active' => 'boolean',
            'is_public' => 'boolean',
        ];
    }

    public function minSubtotalCents(): int
    {
        return (int) round($this->min_subtotal * 100);
    }

    public function grantsFreeShipping(): bool
    {
        return $this->type === self::TYPE_FREESHIP;
    }

    /** Discount (in cents) this coupon gives on the given subtotal. */
    public function discountCents(int $subtotalCents): int
    {
        return match ($this->type) {
            self::TYPE_PERCENT => (int) round($subtotalCents * $this->value / 100),
            self::TYPE_FIXED => min((int) round($this->value * 100), $subtotalCents),
            default => 0,
        };
    }
}
