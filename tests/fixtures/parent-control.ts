import {fireEvent,within} from '@testing-library/react';

export function chooseParentOption(control:HTMLElement,label:string):void {
 fireEvent.click(control);const id=control.getAttribute('aria-controls');const list=id?document.getElementById(id):null;
 if(!list)throw new Error('Parent select did not open its listbox');
 fireEvent.click(within(list).getByRole('option',{name:label}));
}
