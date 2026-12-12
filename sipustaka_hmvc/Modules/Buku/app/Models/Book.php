<?php

namespace Modules\Buku\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Modules\Peminjaman\Models\Loan;

class Book extends Model
{
    protected $fillable = [
        'judul',
        'penulis',
        'penerbit',
        'tahun_terbit',
        'stok',
        'cover_path',
    ];

    public function loans(): HasMany
    {
        return $this->hasMany(Loan::class);
    }
}
