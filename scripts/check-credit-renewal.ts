import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {CreditRenewalModal, UNLIMITED_CHECKOUT_URL} from '../src/components/CreditRenewalModal';

const html = renderToStaticMarkup(React.createElement(CreditRenewalModal, {onClose() {}}));
for (const label of ['Créditos ilimitados', '35 créditos', '64,90', '34,90', '<dialog', 'Fechar renovação de créditos']) assert.ok(html.includes(label), label);
assert.equal(UNLIMITED_CHECKOUT_URL, 'https://app.cncheckout.com.br/checkout/13MSKFJ0SN6JMK?product=154264');
assert.equal(html.split(`href="${UNLIMITED_CHECKOUT_URL}"`).length - 1, 2);
assert.ok(html.includes('Indisponível. Apenas os créditos ilimitados estão disponíveis por R$ 64,90.'));
assert.ok(!html.includes('Renovar 35 créditos'));
assert.ok(html.includes('Ir para ilimitados · R$ 64,90'));
assert.ok(html.includes('após a equipe confirmar o pagamento'));
console.log('Credit renewal render checks passed');
