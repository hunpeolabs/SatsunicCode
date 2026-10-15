import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
List<Object>nodes=list(d.get("nodes"));List<Integer>order=new ArrayList<>();Object at=d.get("head");while(at!=null){int i=(int)num(at);order.add(i);at=obj(nodes.get(i)).get("next");}Map<Integer,Integer>pos=new HashMap<>();for(int i=0;i<order.size();i++)pos.put(order.get(i),i);List<Object>values=new ArrayList<>(),random=new ArrayList<>();for(int i:order){Map<String,Object>n=obj(nodes.get(i));values.add(n.get("value"));Object r=n.get("random");random.add(r==null?null:pos.get((int)num(r)));}Map<String,Object>out=new LinkedHashMap<>();out.put("values",values);out.put("random",random);return out;
    }
}
