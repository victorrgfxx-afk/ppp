#pragma once
#include <cstdint>
typedef int uart_port_t;
typedef enum { UART_SIGNAL_INV_DISABLE = 0, UART_SIGNAL_TXD_INV = (0x1 << 5) } uart_signal_inv_t;
int uart_set_line_inverse(uart_port_t uart_num, uint32_t inverse_mask);
