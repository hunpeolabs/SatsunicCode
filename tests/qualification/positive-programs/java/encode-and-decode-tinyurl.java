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
Map<String,String>byUrl=new HashMap<>(),byCode=new HashMap<>();List<Object>out=new ArrayList<>();int next=1;for(Object raw:list(d.get("operations"))){Map<String,Object>o=obj(raw);if(str(o.get("op")).equals("decode"))out.add(byCode.get(str(o.get("code"))));else{String u=str(o.get("url"));if(!byUrl.containsKey(u)){String c="u/"+Integer.toString(next++,36);byUrl.put(u,c);byCode.put(c,u);}out.add(byUrl.get(u));}}return out;
    }
}
