<?php

use CouponURLs\Original\Autoloading\Autoloader;
use CouponURLs\Original\Environment\Env;

require (function_exists('plugin_dir_path')? plugin_dir_path(__FILE__) : __DIR__) .'/vendor/autoload.php';

require 'original/utilities/facades.php';
require 'original/utilities/collection/collection.php';
require 'original/utilities/text/text.php';
require 'original/utilities/callables/callables.php';
require 'original/utilities/filters/filters.php';
require 'original/environment/env.php';

Env::set(__FILE__);

Env::settings()->environment !== 'production' && require 'original/utilities/text/translation.php';

require Env::directory().'original/autoloading/autoloader.php';

Autoloader::register();