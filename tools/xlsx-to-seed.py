"""Chuyển file "Xuất toàn bộ ra Excel" của kamyhome thành file JSON cùng định dạng
"Tải toàn bộ dữ liệu (JSON)" của app: {v:1, kind:'full-export', cols:{nhóm:[{id, data}]}}.

Dùng:  python tools/xlsx-to-seed.py <file.xlsx> [file-ra.json]
Mặc định ghi ra local/data/seed-demo.json (thư mục này không đưa lên git).

File Excel là bản đọc cho người, mất một số thông tin so với dữ liệu gốc:
- không có uid người tạo: gán by='demo-owner', byName lấy theo cột "Người tạo";
- không có ảnh: images để trống;
- bỏ nhân viên (có email thật), thông báo, bản sao lưu (file sao lưu không có ở đây);
- tồn đầu kỳ chỉ giữ dòng của mã còn tồn tại ("App còn tính" = Có).
Ngày giờ trong file là giờ Việt Nam (UTC+7).
"""
import json, os, sys
from datetime import datetime, timedelta, timezone

import openpyxl

sys.stdout.reconfigure(encoding='utf-8')

VN = timezone(timedelta(hours=7))
OWNER_UID = 'demo-owner'


def ms(v):
    if v is None:
        return None
    if isinstance(v, str):
        v = datetime.fromisoformat(v)
    return int(v.replace(tzinfo=VN).timestamp() * 1000)


def rows(wb, name):
    ws = wb[name]
    data = list(ws.iter_rows(values_only=True))
    head = data[0]
    return [dict(zip(head, r)) for r in data[1:] if any(x is not None for x in r)]


def s(v):
    return '' if v is None else str(v).strip()


def size_of(v):
    # "(tổng)" / "(tổng, chưa chia size)" là ô SL tổng của màu: size rỗng
    v = s(v)
    return '' if v.startswith('(tổng') else v


def main(src, dst):
    wb = openpyxl.load_workbook(src, read_only=True, data_only=True)
    now = int(datetime.now(timezone.utc).timestamp() * 1000)
    cols = {}

    # chi nhánh (cần trước để đổi tên "Thuộc" thành id)
    br_by_name = {}
    cols['branches'] = []
    for r in rows(wb, 'Chi nhánh'):
        bid = s(r['ID'])
        br_by_name[s(r['Tên'])] = bid
        at = ms(r['Ngày tạo'])
        cols['branches'].append({'id': bid, 'data': {
            'name': s(r['Tên']), 'phone': s(r['SĐT']), 'addr': s(r['Địa chỉ']), 'note': s(r['Ghi chú']),
            'at': at, 'by': OWNER_UID, 'byName': s(r['Người tạo']),
            'hist': [{'at': at, 'by': OWNER_UID, 'byName': s(r['Người tạo']), 'act': 'Tạo', 'txt': ''}],
        }})

    # mã hàng + tồn
    stock = {}
    for r in rows(wb, 'Tồn kho'):
        stock.setdefault(s(r['Mã hàng']), {})[s(r['Màu']) + '__' + size_of(r['Size'])] = int(r['Số lượng'] or 0)
    cols['products'] = []
    for r in rows(wb, 'Mã hàng'):
        code = s(r['Mã hàng'])
        cols['products'].append({'id': code, 'data': {
            'code': code, 'name': s(r['Tên']), 'price': int(r['Giá bán'] or 0), 'cost': int(r['Giá vốn'] or 0),
            'minStock': int(r['Tồn tối thiểu'] or 0),
            'colors': [x.strip() for x in s(r['Màu']).split(',') if x.strip()],
            'sizes': [x.strip() for x in s(r['Size']).split(',') if x.strip()],
            'imageId': None, 'images': [], 'stock': stock.get(code, {}),
            'createdAt': ms(r['Ngày tạo']), 'updatedAt': ms(r['Cập nhật']), 'by': OWNER_UID,
        }})

    # phiếu kho
    TYPE = {'Nhập': 'in', 'Xuất': 'out', 'Bán': 'out', 'Điều chỉnh': 'adj'}
    REASON = {'Tồn đầu kỳ': 'init'}
    lines = {}
    for r in rows(wb, 'Dòng phiếu kho'):
        lines.setdefault(s(r['ID phiếu']), []).append({
            'code': s(r['Mã hàng']), 'color': s(r['Màu']), 'size': size_of(r['Size']), 'qty': int(r['SL'] or 0),
            'unit': int(r['Đơn giá'] or 0), 'cost': int(r['Giá vốn'] or 0)})
    cols['moves'] = []
    for r in rows(wb, 'Phiếu kho'):
        mid = s(r['ID phiếu'])
        t, rs = s(r['Loại']), s(r['Lý do'])
        if t not in TYPE or (rs and rs not in REASON):
            raise SystemExit(f'Chưa biết cách chuyển phiếu {mid}: loại "{t}", lý do "{rs}"')
        cols['moves'].append({'id': mid, 'data': {
            'type': TYPE[t], 'reason': REASON.get(rs, ''), 'partner': '', 'note': s(r['Ghi chú']),
            'lines': lines.get(mid, []), 'by': OWNER_UID, 'byName': s(r['Người tạo']), 'at': ms(r['Ngày'])}})

    # khách, NCC
    KIND = {'Khách hàng': 'customer', 'Nhà cung cấp': 'supplier'}
    cols['partners'] = []
    for r in rows(wb, 'Khách hàng, NCC'):
        d = {'kind': KIND[s(r['Loại'])], 'name': s(r['Tên']), 'phone': s(r['SĐT']), 'address': s(r['Địa chỉ']),
             'bank': s(r['Ngân hàng']), 'note': s(r['Ghi chú']), 'createdAt': ms(r['Ngày tạo']), 'by': OWNER_UID}
        th = s(r['Thuộc'])
        if th and th != 'Kho tổng':
            if th not in br_by_name:
                raise SystemExit(f'Khách {d["name"]} thuộc chi nhánh "{th}" không có trong trang Chi nhánh')
            d['branch'] = br_by_name[th]
        if r['Nợ đầu kỳ']:
            raise SystemExit('File có nợ đầu kỳ: cần bổ sung phần chuyển trường này')
        cols['partners'].append({'id': s(r['ID']), 'data': d})

    settings = []
    # tồn đầu kỳ: chỉ dòng hàng còn mã, gộp theo (ngày, mã) và nối với phiếu kho tương ứng
    ot = {}
    for r in rows(wb, 'Tồn đầu kỳ'):
        if s(r['App còn tính']) != 'Có' or not s(r['Loại']).startswith('Hàng'):
            continue
        key = (ms(r['Ngày']), s(r['Mã']))
        ot.setdefault(key, {'rows': [], 'by': s(r['Người nhập'])})['rows'].append(r)
    ot_rows = []
    for i, ((at, code), g) in enumerate(sorted(ot.items())):
        ls = [{'code': code, 'color': s(r['Màu']), 'size': size_of(r['Size']), 'qty': int(r['Số lượng'] or 0),
               'unit': int(r['Giá'] or 0), 'cost': int(r['Giá'] or 0)} for r in g['rows']]
        mv = next((m['id'] for m in cols['moves'] if m['data']['reason'] == 'init' and m['data']['at'] == at
                   and {l['code'] for l in m['data']['lines']} == {code}), None)
        ot_rows.append({'id': 'ot' + format(now, 'x') + str(i), 'k': 'p', 'code': code, 'lines': ls, 'mv': mv, 'at': at,
                        'val': sum(l['qty'] * l['cost'] for l in ls), 'by': OWNER_UID, 'byName': g['by'], 'ed': now})
    if ot_rows:
        settings.append({'id': 'openstock', 'data': {'rows': ot_rows, 'at': now, 'by': OWNER_UID, 'byName': 'import'}})

    # lương nhân viên
    emps = [{'name': s(r['Tên']), 'base': int(r['Lương tháng'] or 0), 'last': int(r['Lương lần ghi gần nhất'] or 0)}
            for r in rows(wb, 'Lương nhân viên')]
    wds = {int(r['Ngày công/tháng']) for r in rows(wb, 'Lương nhân viên') if r['Ngày công/tháng']}
    if emps:
        settings.append({'id': 'expmulti', 'data': {'cats': [], 'emps': emps, 'wd': wds.pop() if len(wds) == 1 else 26,
                                                    'at': now, 'by': OWNER_UID, 'byName': 'import'}})
    cols['settings'] = settings

    out = {'v': 1, 'kind': 'full-export', 'app': 'kamyhome', 'at': now, 'by': 'xlsx-to-seed',
           'note': 'Dữ liệu demo chuyển từ file Excel ' + os.path.basename(src),
           'cols': cols, 'counts': {c: len(L) for c, L in cols.items()}, 'assets': []}
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
    with open(dst, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print('Đã ghi', dst, out['counts'])


if __name__ == '__main__':
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.join('local', 'data', 'seed-demo.json'))
