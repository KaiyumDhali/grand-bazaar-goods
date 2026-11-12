<?php

// Needed for the password-reset e-mail (Blade/markdown mail templates).
return [

    'paths' => [
        resource_path('views'),
    ],

    'compiled' => env('VIEW_COMPILED_PATH', realpath(storage_path('framework/views'))),

];
