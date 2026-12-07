# Referencia de integraciones del cliente

Inventario generado desde el checkout local con `node docs/generate-reference.mjs`. Incluye llamadas literales `.rpc("wc_…")` y `.from("wc_…")` en `src/features/`. El generador usa el parser de TypeScript; no lee archivos de entorno ni consulta la BD.

## Límites del inventario

- Los parámetros son las claves del objeto enviado por el cliente, **no** los tipos/defaults ni la firma verificada de PostgreSQL.
- Los enlaces señalan consumidores y líneas del código al regenerar. Regenerar después de mover llamadas o cambiar contratos.
- No incluye nombres dinámicos, Auth, consultas SQL dentro de funciones ni tablas relacionadas solo dentro de un `select` anidado.
- Una llamada presente no demuestra instalación de la RPC, permisos correctos ni éxito del flujo remoto.
- Para semántica, seguridad e instalación leer [BD y contratos](05-base-datos.md), [Flujos](03-flujos-mygm.md) y [Recursos](06-recursos-y-resultados.md).

## RPC consumidas

**58 nombres únicos**, 59 llamadas literales.

| RPC | Claves enviadas | Consumidores |
| --- | --- | --- |
| `wc_add_mygm_promo` | `p_game_id`, `p_event_id`, `p_segment_id`, `p_promo_type_id`, `p_participants` | [src/features/mygm/services/booking/bookingService.ts:115](../src/features/mygm/services/booking/bookingService.ts#L115) |
| `wc_adjust_mygm_resource` | `p_game_id`, `p_resource`, `p_amount`, `p_reason`, `p_request_id` | [src/features/mygm/services/resources/resourcesService.ts:20](../src/features/mygm/services/resources/resourcesService.ts#L20) |
| `wc_close_mygm_show` | `p_game_id`, `p_event_id`, `p_results` | [src/features/mygm/services/booking/bookingResultsService.ts:210](../src/features/mygm/services/booking/bookingResultsService.ts#L210) |
| `wc_confirm_mygm_booking` | `p_game_id`, `p_event_id` | [src/features/mygm/services/booking/bookingService.ts:269](../src/features/mygm/services/booking/bookingService.ts#L269) |
| `wc_confirm_mygm_season_draft` | `p_game_id`, `p_transition_id`, `p_expected_review` | [src/features/mygm/services/season-draft/seasonDraftService.ts:746](../src/features/mygm/services/season-draft/seasonDraftService.ts#L746) |
| `wc_create_mygm_career` | `p_game_id`, `p_configuration`, `p_wrestler_ids`, `p_championships` | [src/features/mygm/services/career-setup/createCareerService.ts:6](../src/features/mygm/services/career-setup/createCareerService.ts#L6) |
| `wc_delete_mygm_career` | `p_game_id`, `p_confirmation_name` | [src/features/mygm/services/settings/careerSettingsService.ts:130](../src/features/mygm/services/settings/careerSettingsService.ts#L130) |
| `wc_delete_mygm_segment` | `p_game_id`, `p_event_id`, `p_segment_id` | [src/features/mygm/services/booking/bookingService.ts:215](../src/features/mygm/services/booking/bookingService.ts#L215) |
| `wc_extend_mygm_contract` | `p_game_id`, `p_membership_id`, `p_request_id`, `p_added_weeks`, `p_cost` | [src/features/mygm/services/market/marketContractsService.ts:176](../src/features/mygm/services/market/marketContractsService.ts#L176) |
| `wc_get_mygm_booking_feuds` | `p_game_id`, `p_event_id` | [src/features/mygm/services/booking/bookingResultsService.ts:129](../src/features/mygm/services/booking/bookingResultsService.ts#L129) |
| `wc_get_mygm_career_header` | `p_game_id` | [src/features/mygm/services/mygmService.ts:65](../src/features/mygm/services/mygmService.ts#L65) |
| `wc_get_mygm_career_settings` | `p_game_id` | [src/features/mygm/services/settings/careerSettingsService.ts:75](../src/features/mygm/services/settings/careerSettingsService.ts#L75) |
| `wc_get_mygm_championship_detail` | `p_game_id`, `p_title_id` | [src/features/mygm/services/championships/championshipDetailService.ts:314](../src/features/mygm/services/championships/championshipDetailService.ts#L314) |
| `wc_get_mygm_championship_reigns` | `p_game_id`, `p_title_id`, `p_page`, `p_page_size` | [src/features/mygm/services/championships/championshipDetailService.ts:340](../src/features/mygm/services/championships/championshipDetailService.ts#L340) |
| `wc_get_mygm_championships` | `p_game_id`, `p_gender`, `p_category`, `p_status`, `p_search`, `p_page`, `p_page_size` | [src/features/mygm/services/championships/championshipsService.ts:160](../src/features/mygm/services/championships/championshipsService.ts#L160) |
| `wc_get_mygm_dashboard` | `p_game_id` | [src/features/mygm/services/dashboardService.ts:29](../src/features/mygm/services/dashboardService.ts#L29) |
| `wc_get_mygm_featured_rivalries` | `p_game_id` | [src/features/mygm/services/rivalries/rivalriesService.ts:238](../src/features/mygm/services/rivalries/rivalriesService.ts#L238) |
| `wc_get_mygm_latest_show` | `p_game_id` | [src/features/mygm/services/show-history/showHistoryService.ts:366](../src/features/mygm/services/show-history/showHistoryService.ts#L366) |
| `wc_get_mygm_market` | `p_game_id`, `p_gender`, `p_class`, `p_role`, `p_category`, `p_search`, `p_sort`, `p_page`, `p_page_size` | [src/features/mygm/services/market/marketService.ts:117](../src/features/mygm/services/market/marketService.ts#L117) |
| `wc_get_mygm_market_profile` | `p_game_id`, `p_catalog_wrestler_id`, `p_history_limit` | [src/features/mygm/services/market/marketService.ts:176](../src/features/mygm/services/market/marketService.ts#L176) |
| `wc_get_mygm_match_for_editing` | `p_game_id`, `p_event_id`, `p_segment_id` | [src/features/mygm/services/booking/bookingService.ts:139](../src/features/mygm/services/booking/bookingService.ts#L139) |
| `wc_get_mygm_match_options` | `p_game_id`, `p_event_id` | [src/features/mygm/services/booking/bookingService.ts:45](../src/features/mygm/services/booking/bookingService.ts#L45) |
| `wc_get_mygm_news` | `p_game_id`, `p_limit` | [src/features/mygm/services/news/newsService.ts:137](../src/features/mygm/services/news/newsService.ts#L137) |
| `wc_get_mygm_news_history` | `p_game_id`, `p_event_type`, `p_search`, `p_page`, `p_page_size` | [src/features/mygm/services/news/newsService.ts:238](../src/features/mygm/services/news/newsService.ts#L238) |
| `wc_get_mygm_promo_for_editing` | `p_game_id`, `p_event_id`, `p_segment_id` | [src/features/mygm/services/booking/bookingService.ts:164](../src/features/mygm/services/booking/bookingService.ts#L164) |
| `wc_get_mygm_promo_options` | `p_game_id`, `p_event_id` | [src/features/mygm/services/booking/bookingService.ts:99](../src/features/mygm/services/booking/bookingService.ts#L99) |
| `wc_get_mygm_rating_records` | `p_game_id`, `p_record`, `p_page`, `p_page_size` | [src/features/mygm/services/record-book/recordBookPageService.ts:374](../src/features/mygm/services/record-book/recordBookPageService.ts#L374) |
| `wc_get_mygm_record_book_summary` | `p_game_id` | [src/features/mygm/services/record-book/recordBookService.ts:89](../src/features/mygm/services/record-book/recordBookService.ts#L89) |
| `wc_get_mygm_reign_defenses` | `p_game_id`, `p_title_id`, `p_reign_id`, `p_page`, `p_page_size` | [src/features/mygm/services/championships/championshipDetailService.ts:369](../src/features/mygm/services/championships/championshipDetailService.ts#L369) |
| `wc_get_mygm_reign_records` | `p_game_id`, `p_record`, `p_page`, `p_page_size` | [src/features/mygm/services/record-book/recordBookPageService.ts:309](../src/features/mygm/services/record-book/recordBookPageService.ts#L309) |
| `wc_get_mygm_resource_history` | `p_game_id`, `p_resource`, `p_from_tick`, `p_to_tick`, `p_page`, `p_page_size` | [src/features/mygm/services/resources/resourcesService.ts:13](../src/features/mygm/services/resources/resourcesService.ts#L13) |
| `wc_get_mygm_resource_overview` | `p_game_id`, `p_resource` | [src/features/mygm/services/resources/resourcesService.ts:6](../src/features/mygm/services/resources/resourcesService.ts#L6) |
| `wc_get_mygm_rivalries` | `p_game_id`, `p_status`, `p_kind`, `p_search`, `p_page`, `p_page_size` | [src/features/mygm/services/rivalries/rivalriesService.ts:317](../src/features/mygm/services/rivalries/rivalriesService.ts#L317) |
| `wc_get_mygm_rivalry_detail` | `p_game_id`, `p_feud_id`, `p_history_limit` | [src/features/mygm/services/rivalries/rivalriesService.ts:263](../src/features/mygm/services/rivalries/rivalriesService.ts#L263) |
| `wc_get_mygm_roster` | `p_game_id`, `p_gender`, `p_class`, `p_role`, `p_category`, `p_search`, `p_sort`, `p_page`, `p_page_size` | [src/features/mygm/services/roster/careerRosterService.ts:335](../src/features/mygm/services/roster/careerRosterService.ts#L335) |
| `wc_get_mygm_season_draft_options` | `p_game_id`, `p_transition_id`, `p_gender`, `p_class`, `p_role`, `p_category`, `p_search`, `p_sort`, `p_page`, `p_page_size` | [src/features/mygm/services/season-draft/seasonDraftService.ts:384](../src/features/mygm/services/season-draft/seasonDraftService.ts#L384) |
| `wc_get_mygm_season_draft_review` | `p_game_id`, `p_transition_id` | [src/features/mygm/services/season-draft/seasonDraftService.ts:701](../src/features/mygm/services/season-draft/seasonDraftService.ts#L701) |
| `wc_get_mygm_season_transition` | `p_game_id` | [src/features/mygm/services/season-draft/seasonDraftService.ts:233](../src/features/mygm/services/season-draft/seasonDraftService.ts#L233) |
| `wc_get_mygm_show_detail` | `p_game_id`, `p_event_id` | [src/features/mygm/services/show-history/showHistoryService.ts:338](../src/features/mygm/services/show-history/showHistoryService.ts#L338) |
| `wc_get_mygm_show_history` | `p_game_id`, `p_page`, `p_page_size` | [src/features/mygm/services/show-history/showHistoryService.ts:308](../src/features/mygm/services/show-history/showHistoryService.ts#L308) |
| `wc_get_mygm_wrestler_contract_history` | `p_game_id`, `p_wrestler_id`, `p_page`, `p_page_size` | [src/features/mygm/services/roster/contractHistoryService.ts:170](../src/features/mygm/services/roster/contractHistoryService.ts#L170) |
| `wc_get_mygm_wrestler_profile_with_reigns` | `p_game_id`, `p_wrestler_id`, `p_history_limit` | [src/features/mygm/services/roster/careerRosterService.ts:433](../src/features/mygm/services/roster/careerRosterService.ts#L433) |
| `wc_get_mygm_wrestler_records` | `p_game_id`, `p_record`, `p_page`, `p_page_size` | [src/features/mygm/services/record-book/recordBookPageService.ts:345](../src/features/mygm/services/record-book/recordBookPageService.ts#L345) |
| `wc_manage_mygm_rivalry` | `p_game_id`, `p_feud_id`, `p_action`, `p_winning_side` | [src/features/mygm/services/rivalries/rivalriesService.ts:17](../src/features/mygm/services/rivalries/rivalriesService.ts#L17) |
| `wc_move_mygm_segment` | `p_game_id`, `p_event_id`, `p_segment_id`, `p_direction` | [src/features/mygm/services/booking/bookingService.ts:232](../src/features/mygm/services/booking/bookingService.ts#L232) |
| `wc_open_mygm_booking` | `p_game_id` | [src/features/mygm/services/booking/bookingService.ts:24](../src/features/mygm/services/booking/bookingService.ts#L24)<br>[src/features/mygm/services/booking/bookingService.ts:249](../src/features/mygm/services/booking/bookingService.ts#L249) |
| `wc_rename_mygm_career` | `p_game_id`, `p_name` | [src/features/mygm/services/settings/careerSettingsService.ts:101](../src/features/mygm/services/settings/careerSettingsService.ts#L101) |
| `wc_reopen_mygm_booking` | `p_game_id`, `p_event_id` | [src/features/mygm/services/booking/bookingService.ts:289](../src/features/mygm/services/booking/bookingService.ts#L289) |
| `wc_resolve_mygm_route` | `p_career_ref`, `p_title_ref` | [src/features/mygm/services/mygmRouteService.ts:9](../src/features/mygm/services/mygmRouteService.ts#L9) |
| `wc_resolve_mygm_wrestler_route` | `p_career_ref`, `p_wrestler_ref` | [src/features/mygm/services/mygmRouteService.ts:45](../src/features/mygm/services/mygmRouteService.ts#L45) |
| `wc_save_mygm_match` | `p_game_id`, `p_event_id`, `p_segment_id`, `p_format_id`, `p_stipulation_id`, `p_participants`, `p_operation`, `p_title_id`, `p_interference` | [src/features/mygm/services/booking/bookingService.ts:66](../src/features/mygm/services/booking/bookingService.ts#L66) |
| `wc_save_mygm_rivalry` | `p_game_id`, `p_feud_id`, `p_request_id`, `p_kind`, `p_level`, `p_started_tick`, `p_participants` | [src/features/mygm/services/rivalries/rivalriesService.ts:32](../src/features/mygm/services/rivalries/rivalriesService.ts#L32) |
| `wc_save_mygm_season_balances` | `p_game_id`, `p_transition_id`, `p_starting_money`, `p_starting_fans` | [src/features/mygm/services/season-draft/seasonDraftService.ts:501](../src/features/mygm/services/season-draft/seasonDraftService.ts#L501) |
| `wc_save_mygm_season_draft` | `p_game_id`, `p_transition_id`, `p_draft_keys` | [src/features/mygm/services/season-draft/seasonDraftService.ts:444](../src/features/mygm/services/season-draft/seasonDraftService.ts#L444) |
| `wc_save_mygm_season_retention` | `p_game_id`, `p_transition_id`, `p_membership_ids` | [src/features/mygm/services/season-draft/seasonDraftService.ts:266](../src/features/mygm/services/season-draft/seasonDraftService.ts#L266) |
| `wc_sign_mygm_wrestler` | `p_game_id`, `p_request_id`, `p_contract_weeks`, `p_source`, `p_wrestler_id`, `p_catalog_wrestler_id`, `p_cost` | [src/features/mygm/services/market/marketContractsService.ts:107](../src/features/mygm/services/market/marketContractsService.ts#L107) |
| `wc_terminate_mygm_contract` | `p_game_id`, `p_membership_id`, `p_request_id` | [src/features/mygm/services/market/marketContractsService.ts:67](../src/features/mygm/services/market/marketContractsService.ts#L67) |
| `wc_update_mygm_promo` | `p_game_id`, `p_event_id`, `p_segment_id`, `p_promo_type_id`, `p_participants` | [src/features/mygm/services/booking/bookingService.ts:191](../src/features/mygm/services/booking/bookingService.ts#L191) |

## Tablas consultadas directamente

**12 nombres únicos**.
Esto no es una lista completa de tablas. La biblioteca también lee `wc_game_brands` y `wc_game_managers` mediante relaciones embebidas del select de `wc_games`.

| Tabla | Consumidores |
| --- | --- |
| `wc_catalog_brands` | [src/features/mygm/services/career-setup/careerSetupService.ts:9](../src/features/mygm/services/career-setup/careerSetupService.ts#L9) |
| `wc_catalog_managers` | [src/features/mygm/services/career-setup/careerSetupService.ts:15](../src/features/mygm/services/career-setup/careerSetupService.ts#L15) |
| `wc_catalog_titles` | [src/features/mygm/services/career-setup/championshipsService.ts:7](../src/features/mygm/services/career-setup/championshipsService.ts#L7) |
| `wc_catalog_wrestler_classes` | [src/features/mygm/services/career-setup/rosterService.ts:14](../src/features/mygm/services/career-setup/rosterService.ts#L14) |
| `wc_catalog_wrestlers` | [src/features/mygm/services/career-setup/rosterService.ts:31](../src/features/mygm/services/career-setup/rosterService.ts#L31) |
| `wc_events` | [src/features/mygm/services/dashboardService.ts:8](../src/features/mygm/services/dashboardService.ts#L8) |
| `wc_game_titles` | [src/features/mygm/services/mygmRouteService.ts:29](../src/features/mygm/services/mygmRouteService.ts#L29) |
| `wc_game_wrestlers` | [src/features/mygm/services/booking/bookingResultsService.ts:160](../src/features/mygm/services/booking/bookingResultsService.ts#L160)<br>[src/features/mygm/services/roster/careerRosterService.ts:408](../src/features/mygm/services/roster/careerRosterService.ts#L408) |
| `wc_games` | [src/features/mygm/services/mygmService.ts:11](../src/features/mygm/services/mygmService.ts#L11) |
| `wc_match_ratings` | [src/features/mygm/services/booking/bookingResultsService.ts:26](../src/features/mygm/services/booking/bookingResultsService.ts#L26) |
| `wc_mygm_difficulties` | [src/features/mygm/services/career-setup/careerSetupService.ts:21](../src/features/mygm/services/career-setup/careerSetupService.ts#L21) |
| `wc_promo_ratings` | [src/features/mygm/services/booking/bookingResultsService.ts:49](../src/features/mygm/services/booking/bookingResultsService.ts#L49) |

## Dónde encontrar los tipos de respuesta

Los servicios importan sus tipos desde `src/features/mygm/types/` por área: booking, career-setup, championships, market, news, record-book, resources, rivalries, roster, season-draft, settings y show-history. Encabezado/dashboard y rutas tienen tipos propios. Recursos reexporta el contrato de `supabase/contracts/mygm-resources.types.ts`.

Leer la función consumidora completa para verificar identidad, coherencia, arrays vacíos, paginación y errores. Una anotación `as Tipo` no es validación runtime.
