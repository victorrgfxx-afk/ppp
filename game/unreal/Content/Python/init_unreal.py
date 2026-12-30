"""(V137) Unreal runs this file by itself at every start of the editor: the menu "Poiana" and, the first time, the question whether to bring the map in."""
import traceback

import unreal

try:
    import poiana_import
    poiana_import.la_pornire()
except Exception:
    unreal.log_error('Poiana: ' + traceback.format_exc())
